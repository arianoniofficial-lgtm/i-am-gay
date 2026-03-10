"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { analysisApi } from "@/lib/api";
import { Upload, FileType, Loader2, CheckCircle2, AlertCircle } from "lucide-react";

interface Props {
  onComplete: (reportId: string) => void;
}

type UploadState = "idle" | "uploading" | "processing" | "done" | "error";

const ACCEPTED = {
  "text/csv": [".csv"],
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
  "application/vnd.ms-excel": [".xls"],
  "application/json": [".json"],
  "application/pdf": [".pdf"],
  "image/png": [".png"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/tiff": [".tiff"],
};

export default function FileUpload({ onComplete }: Props) {
  const [state, setState] = useState<UploadState>("idle");
  const [progress, setProgress] = useState(0);
  const [fileName, setFileName] = useState("");
  const [reportId, setReportId] = useState<string | null>(null);

  const pollStatus = useCallback(
    async (id: string) => {
      const interval = setInterval(async () => {
        try {
          const res = await analysisApi.status(id);
          const { status, progress: pct } = res.data;
          setProgress(pct);

          if (status === "completed") {
            clearInterval(interval);
            setState("done");
            setTimeout(() => onComplete(id), 800);
          } else if (status === "failed") {
            clearInterval(interval);
            setState("error");
            toast.error(res.data.error_message || "Analysis failed");
          }
        } catch {
          clearInterval(interval);
          setState("error");
        }
      }, 1500);
    },
    [onComplete]
  );

  const onDrop = useCallback(
    async (accepted: File[]) => {
      if (!accepted.length) return;
      const file = accepted[0];
      setFileName(file.name);
      setState("uploading");
      setProgress(0);

      try {
        const res = await analysisApi.upload(file);
        const { report_id } = res.data;
        setReportId(report_id);
        setState("processing");
        pollStatus(report_id);
      } catch (err: any) {
        setState("error");
        toast.error(err.response?.data?.detail || "Upload failed");
      }
    },
    [pollStatus]
  );

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: ACCEPTED,
    maxFiles: 1,
    maxSize: 50 * 1024 * 1024,
    disabled: state !== "idle" && state !== "error",
  });

  const reset = () => {
    setState("idle");
    setProgress(0);
    setFileName("");
    setReportId(null);
  };

  return (
    <div className="w-full">
      <AnimatePresence mode="wait">
        {(state === "idle" || state === "error") && (
          <motion.div
            key="dropzone"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            {...(getRootProps() as any)}
            className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all duration-200 ${
              isDragReject
                ? "border-fin-red/60 bg-fin-red/5"
                : isDragActive
                ? "border-brand-blue/60 bg-brand-blue/5"
                : state === "error"
                ? "border-fin-red/40 bg-fin-red/5"
                : "border-white/10 hover:border-brand-blue/40 hover:bg-brand-blue/5"
            }`}
          >
            <input {...getInputProps()} />
            <div className="flex flex-col items-center gap-4">
              {state === "error" ? (
                <AlertCircle className="w-12 h-12 text-fin-red" />
              ) : (
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
                  isDragActive ? "bg-brand-blue/20" : "bg-white/5"
                }`}>
                  <Upload className={`w-7 h-7 ${isDragActive ? "text-brand-blue" : "text-gray-400"}`} />
                </div>
              )}
              <div>
                <p className="text-base font-semibold text-gray-200">
                  {state === "error"
                    ? "Upload failed — try again"
                    : isDragActive
                    ? "Drop your file here"
                    : "Drag & drop or click to upload"}
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  CSV, XLSX, JSON, PDF, or scanned images (max 50 MB)
                </p>
              </div>
              <div className="flex gap-2 flex-wrap justify-center">
                {["CSV", "XLSX", "JSON", "PDF", "PNG", "JPG"].map((ext) => (
                  <span
                    key={ext}
                    className="text-xs bg-white/5 border border-white/10 px-2.5 py-1 rounded-lg text-gray-400"
                  >
                    {ext}
                  </span>
                ))}
              </div>
              {state === "error" && (
                <button onClick={(e) => { e.stopPropagation(); reset(); }} className="btn-secondary text-sm">
                  Reset
                </button>
              )}
            </div>
          </motion.div>
        )}

        {(state === "uploading" || state === "processing") && (
          <motion.div
            key="processing"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="card text-center py-10"
          >
            <div className="flex flex-col items-center gap-6">
              <div className="relative">
                <div className="w-16 h-16 rounded-full border-2 border-brand-blue/20 flex items-center justify-center">
                  <FileType className="w-7 h-7 text-brand-blue" />
                </div>
                <div className="absolute -top-1 -right-1">
                  <Loader2 className="w-5 h-5 text-brand-blue animate-spin" />
                </div>
              </div>
              <div>
                <p className="font-semibold text-white">{fileName}</p>
                <p className="text-sm text-gray-400 mt-1">
                  {state === "uploading" ? "Uploading file…" : "Running analysis pipeline…"}
                </p>
              </div>
              <div className="w-full max-w-xs">
                <div className="flex justify-between text-xs text-gray-500 mb-2">
                  <span>Progress</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-2 bg-bg-secondary rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-brand-blue to-brand-purple rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.4 }}
                  />
                </div>
              </div>
              <div className="flex gap-2 text-xs text-gray-500">
                {["OCR", "Normalize", "Metrics", "Anomalies", "AI Summary"].map((step, i) => (
                  <span
                    key={step}
                    className={`px-2 py-1 rounded-lg border ${
                      progress > i * 20
                        ? "border-brand-blue/40 text-brand-blue bg-brand-blue/10"
                        : "border-white/5"
                    }`}
                  >
                    {step}
                  </span>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {state === "done" && (
          <motion.div
            key="done"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            className="card text-center py-10"
          >
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 bg-fin-green/10 border border-fin-green/30 rounded-full flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-fin-green" />
              </div>
              <div>
                <p className="font-semibold text-white">Analysis Complete</p>
                <p className="text-sm text-gray-400 mt-1">Redirecting to report…</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

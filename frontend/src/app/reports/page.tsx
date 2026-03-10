"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import toast from "react-hot-toast";
import Navbar from "@/components/Navbar";
import { reportsApi } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import {
  FileText,
  Trash2,
  ChevronRight,
  AlertTriangle,
  CheckCircle2,
  Clock,
  XCircle,
  Search,
  BarChart3,
} from "lucide-react";

interface ReportSummary {
  id: string;
  filename: string;
  file_type: string;
  status: string;
  row_count: number;
  col_count: number;
  anomaly_count: number;
  summary_preview: string;
  created_at: string;
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { icon: any; label: string; cls: string }> = {
    completed: { icon: CheckCircle2, label: "Completed", cls: "text-fin-green border-fin-green/30 bg-fin-green/10" },
    processing: { icon: Clock, label: "Processing", cls: "text-brand-blue border-brand-blue/30 bg-brand-blue/10" },
    failed: { icon: XCircle, label: "Failed", cls: "text-fin-red border-fin-red/30 bg-fin-red/10" },
  };
  const s = map[status] || map.processing;
  const Icon = s.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border ${s.cls}`}>
      <Icon className="w-3 h-3" />
      {s.label}
    </span>
  );
}

export default function ReportsPage() {
  const router = useRouter();
  const [reports, setReports] = useState<ReportSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) { router.replace("/"); return; }
    loadReports();
  }, [router]);

  const loadReports = async () => {
    setLoading(true);
    try {
      const res = await reportsApi.list();
      setReports(res.data);
    } catch {
      toast.error("Failed to load reports");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm("Delete this report?")) return;
    setDeleting(id);
    try {
      await reportsApi.delete(id);
      setReports((prev) => prev.filter((r) => r.id !== id));
      toast.success("Report deleted");
    } catch {
      toast.error("Delete failed");
    } finally {
      setDeleting(null);
    }
  };

  const filtered = reports.filter(
    (r) =>
      r.filename.toLowerCase().includes(search.toLowerCase()) ||
      r.status.toLowerCase().includes(search.toLowerCase())
  );

  const formatDate = (d: string) => {
    try { return format(new Date(d), "MMM d, yyyy · h:mm a"); } catch { return d; }
  };

  return (
    <div className="min-h-screen bg-bg-primary">
      <Navbar />
      <main className="pt-24 pb-12 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8"
        >
          <div>
            <h1 className="text-2xl font-bold text-white">Reports</h1>
            <p className="text-gray-500 text-sm mt-0.5">{reports.length} total analyses</p>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input
              type="text"
              placeholder="Search reports…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-9 w-full sm:w-64 text-sm"
            />
          </div>
        </motion.div>

        {loading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="card h-24 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="card flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 bg-bg-secondary rounded-2xl flex items-center justify-center mb-4">
              <BarChart3 className="w-8 h-8 text-gray-600" />
            </div>
            <p className="text-gray-300 font-semibold">
              {search ? "No matching reports" : "No reports yet"}
            </p>
            <p className="text-gray-600 text-sm mt-1">
              {search ? "Try a different search term" : "Upload a file on the Dashboard to get started"}
            </p>
            {!search && (
              <button
                onClick={() => router.push("/dashboard")}
                className="btn-primary mt-4 text-sm"
              >
                Go to Dashboard
              </button>
            )}
          </div>
        ) : (
          <AnimatePresence>
            <div className="space-y-3">
              {filtered.map((report, i) => (
                <motion.div
                  key={report.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ delay: i * 0.04 }}
                  onClick={() => router.push(`/reports/${report.id}`)}
                  className="card cursor-pointer hover:border-white/10 hover:bg-bg-hover transition-all duration-200 group"
                >
                  <div className="flex items-center gap-4">
                    {/* Icon */}
                    <div className="w-11 h-11 bg-bg-secondary rounded-xl flex items-center justify-center border border-white/5 flex-shrink-0">
                      <FileText className="w-5 h-5 text-gray-400" />
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 flex-wrap">
                        <p className="font-semibold text-gray-200 truncate max-w-xs">
                          {report.filename}
                        </p>
                        <StatusBadge status={report.status} />
                        {report.anomaly_count > 0 && (
                          <span className="text-xs flex items-center gap-1 text-fin-amber">
                            <AlertTriangle className="w-3 h-3" />
                            {report.anomaly_count} anomalies
                          </span>
                        )}
                      </div>
                      {report.summary_preview && (
                        <p className="text-xs text-gray-500 mt-1 line-clamp-1">
                          {report.summary_preview}
                        </p>
                      )}
                      <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-600">
                        <span>{formatDate(report.created_at)}</span>
                        {report.row_count && (
                          <>
                            <span>·</span>
                            <span>{report.row_count.toLocaleString()} rows</span>
                          </>
                        )}
                        {report.file_type && (
                          <>
                            <span>·</span>
                            <span className="uppercase">{report.file_type}</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        onClick={(e) => handleDelete(e, report.id)}
                        disabled={deleting === report.id}
                        className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-600 hover:text-fin-red hover:bg-fin-red/10 transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-gray-400 transition-colors" />
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </AnimatePresence>
        )}
      </main>
    </div>
  );
}

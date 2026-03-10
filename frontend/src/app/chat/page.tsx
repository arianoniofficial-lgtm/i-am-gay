"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "@/components/Navbar";
import { streamChat } from "@/lib/api";
import { reportsApi } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import ReactMarkdown from "react-markdown";
import {
  Send,
  Bot,
  User,
  Loader2,
  FileText,
  ChevronDown,
  Sparkles,
  MessageSquare,
} from "lucide-react";

interface Message {
  role: "user" | "assistant";
  content: string;
  streaming?: boolean;
}

interface ReportOption {
  id: string;
  filename: string;
}

const GENERAL_SUGGESTIONS = [
  "What is a liquidity ratio and why does it matter?",
  "How is the debt-to-assets ratio calculated?",
  "What does a high stress score indicate?",
  "Explain revenue growth and how to interpret it",
  "What is the Isolation Forest anomaly detection algorithm?",
  "What are common financial red flags in SEC filings?",
];

const REPORT_SUGGESTIONS = [
  "Summarise the key financial highlights of this report",
  "Are there any compliance or risk concerns?",
  "Explain the detected anomalies and their severity",
  "How does revenue compare to the prior period?",
  "What does the gross margin tell us about this business?",
  "What strategic actions would you recommend based on these results?",
];

export default function ChatPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [reports, setReports] = useState<ReportOption[]>([]);
  const [selectedReport, setSelectedReport] = useState<string | null>(null);
  const [showReports, setShowReports] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!isAuthenticated()) { router.replace("/"); return; }
    loadReports();
    const reportParam = searchParams.get("report");
    if (reportParam) setSelectedReport(reportParam);
  }, [router, searchParams]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const loadReports = async () => {
    try {
      const res = await reportsApi.list();
      const completed = res.data.filter((r: any) => r.status === "completed");
      setReports(completed);
    } catch { /* ignore */ }
  };

  const selectedReportName = reports.find((r) => r.id === selectedReport)?.filename;

  const sendMessage = async (text?: string) => {
    const msg = (text || input).trim();
    if (!msg || loading) return;
    setInput("");

    const userMessage: Message = { role: "user", content: msg };
    const assistantMessage: Message = { role: "assistant", content: "", streaming: true };

    setMessages((prev) => [...prev, userMessage, assistantMessage]);
    setLoading(true);

    const history = messages.map((m) => ({ role: m.role, content: m.content }));

    streamChat(
      msg,
      selectedReport,
      history,
      (token) => {
        setMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last.role === "assistant") {
            updated[updated.length - 1] = { ...last, content: last.content + token };
          }
          return updated;
        });
      },
      () => {
        setMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last.role === "assistant") {
            updated[updated.length - 1] = { ...last, streaming: false };
          }
          return updated;
        });
        setLoading(false);
      },
      (err) => {
        setMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last.role === "assistant") {
            updated[updated.length - 1] = {
              ...last,
              content: `Error: ${err}`,
              streaming: false,
            };
          }
          return updated;
        });
        setLoading(false);
      }
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary flex flex-col">
      <Navbar />
      <main className="flex-1 flex flex-col pt-16 max-w-4xl mx-auto w-full px-4">
        {/* Toolbar */}
        <div className="flex items-center justify-between py-4 border-b border-white/5">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-brand-blue" />
            <span className="text-sm font-semibold text-white">AI Financial Assistant</span>
            <span className="text-xs bg-brand-blue/20 text-brand-blue border border-brand-blue/30 px-2 py-0.5 rounded-full">
              Ollama · RAG
            </span>
          </div>

          {/* Report selector */}
          <div className="relative">
            <button
              onClick={() => setShowReports(!showReports)}
              className="flex items-center gap-2 text-sm btn-secondary py-1.5 px-3"
            >
              <FileText className="w-4 h-4 text-gray-400" />
              <span className="max-w-[140px] truncate text-xs">
                {selectedReportName || "No report selected"}
              </span>
              <ChevronDown className={`w-3 h-3 text-gray-400 transition-transform ${showReports ? "rotate-180" : ""}`} />
            </button>

            <AnimatePresence>
              {showReports && (
                <motion.div
                  initial={{ opacity: 0, y: -5, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -5, scale: 0.97 }}
                  className="absolute right-0 top-full mt-1 w-64 bg-bg-card border border-white/10 rounded-xl shadow-2xl z-50 overflow-hidden"
                >
                  <button
                    onClick={() => { setSelectedReport(null); setShowReports(false); }}
                    className={`w-full text-left px-4 py-2.5 text-sm hover:bg-white/5 transition-colors ${!selectedReport ? "text-brand-blue" : "text-gray-400"}`}
                  >
                    No context (general)
                  </button>
                  {reports.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => { setSelectedReport(r.id); setShowReports(false); }}
                      className={`w-full text-left px-4 py-2.5 text-sm hover:bg-white/5 transition-colors truncate ${selectedReport === r.id ? "text-brand-blue" : "text-gray-400"}`}
                    >
                      {r.filename}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto py-6 space-y-6">
          {messages.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center h-full text-center py-16"
            >
              <div className="w-16 h-16 bg-brand-blue/10 border border-brand-blue/20 rounded-2xl flex items-center justify-center mb-4">
                <Sparkles className="w-8 h-8 text-brand-blue" />
              </div>
              <h2 className="text-lg font-semibold text-white mb-2">
                Ask about your financial data
              </h2>
              <p className="text-gray-500 text-sm max-w-sm mb-8">
                {selectedReport
                  ? `Chatting with context from: ${selectedReportName}`
                  : "Select a report above for context-aware answers"}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg">
                {(selectedReport ? REPORT_SUGGESTIONS : GENERAL_SUGGESTIONS).map((s) => (
                  <button
                    key={s}
                    onClick={() => sendMessage(s)}
                    className="text-left text-xs text-gray-400 bg-bg-card border border-white/5 hover:border-brand-blue/30 hover:text-gray-200 px-3 py-2.5 rounded-xl transition-all duration-200"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {msg.role === "assistant" && (
                <div className="w-8 h-8 bg-brand-blue/20 border border-brand-blue/30 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Bot className="w-4 h-4 text-brand-blue" />
                </div>
              )}

              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-brand-blue text-white rounded-tr-sm"
                    : "bg-bg-card border border-white/5 text-gray-200 rounded-tl-sm"
                }`}
              >
                {msg.role === "assistant" ? (
                  <div className="prose prose-sm prose-invert max-w-none">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                    {msg.streaming && (
                      <span className="inline-block w-1.5 h-4 bg-brand-blue ml-0.5 cursor-blink" />
                    )}
                  </div>
                ) : (
                  msg.content
                )}
              </div>

              {msg.role === "user" && (
                <div className="w-8 h-8 bg-gray-700 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                  <User className="w-4 h-4 text-gray-300" />
                </div>
              )}
            </motion.div>
          ))}

          {loading && messages[messages.length - 1]?.content === "" && (
            <div className="flex gap-3 justify-start">
              <div className="w-8 h-8 bg-brand-blue/20 border border-brand-blue/30 rounded-lg flex items-center justify-center">
                <Bot className="w-4 h-4 text-brand-blue" />
              </div>
              <div className="bg-bg-card border border-white/5 rounded-2xl rounded-tl-sm px-4 py-3">
                <div className="flex gap-1.5">
                  {[0, 1, 2].map((i) => (
                    <motion.div
                      key={i}
                      className="w-1.5 h-1.5 bg-gray-500 rounded-full"
                      animate={{ y: [0, -4, 0] }}
                      transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="border-t border-white/5 py-4">
          <div className="flex gap-3 items-end">
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about anomalies, ratios, revenue trends…"
                disabled={loading}
                rows={1}
                className="input resize-none pr-12 max-h-32 overflow-y-auto"
                style={{ minHeight: "48px" }}
              />
            </div>
            <button
              onClick={() => sendMessage()}
              disabled={!input.trim() || loading}
              className="btn-primary px-4 py-3 flex-shrink-0"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </div>
          <p className="text-xs text-gray-700 mt-2 text-center">
            Enter to send · Shift+Enter for new line · Powered by Ollama (local, private)
          </p>
        </div>
      </main>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import dynamic from "next/dynamic";
import Navbar from "@/components/Navbar";
import FileUpload from "@/components/FileUpload";
import MetricsCard from "@/components/MetricsCard";
import { reportsApi } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import {
  Droplets,
  TrendingDown,
  TrendingUp,
  AlertTriangle,
  Shield,
  FileText,
  ChevronRight,
  RefreshCw,
  DollarSign,
  BarChart3,
  Building2,
  Calendar,
  Percent,
} from "lucide-react";

const RevenueChart      = dynamic(() => import("@/components/RevenueChart"), { ssr: false });
const AnomalyChart      = dynamic(() => import("@/components/AnomalyChart"), { ssr: false });
const PeriodComparison  = dynamic(() => import("@/components/PeriodComparisonChart"), { ssr: false });

interface ReportSummary {
  id: string;
  filename: string;
  status: string;
  anomaly_count: number;
  summary_preview: string;
  created_at: string;
}

function fmt(val: number | null | undefined, decimals = 2): string {
  if (val == null) return "N/A";
  const abs = Math.abs(val);
  if (abs >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000)     return `${(val / 1_000).toFixed(1)}K`;
  return val.toFixed(decimals);
}

export default function DashboardPage() {
  const router = useRouter();
  const [latestReport, setLatestReport] = useState<any>(null);
  const [reports, setReports] = useState<ReportSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated()) { router.replace("/"); return; }
    loadDashboard();
  }, [router]);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const res = await reportsApi.list();
      const list: ReportSummary[] = res.data;
      setReports(list);
      if (list.length > 0 && list[0].status === "completed") {
        const detail = await reportsApi.get(list[0].id);
        setLatestReport(detail.data);
      }
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  };

  const handleUploadComplete = (reportId: string) => {
    router.push(`/reports/${reportId}`);
  };

  const m      = latestReport?.metrics ?? {};
  const charts = latestReport?.charts  ?? {};

  return (
    <div className="min-h-screen bg-bg-primary">
      <Navbar />
      <main className="pt-24 pb-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-8"
        >
          <div>
            <h1 className="text-2xl font-bold text-white">Dashboard</h1>
            <p className="text-gray-500 text-sm mt-0.5">
              Upload financial data or review your latest analysis
            </p>
          </div>
          <button
            onClick={loadDashboard}
            className="btn-secondary flex items-center gap-2 text-sm"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </motion.div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

          {/* ── Left sidebar ────────────────────────────────────────────────── */}
          <div className="xl:col-span-1 space-y-4">
            <div className="card">
              <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">
                Upload Financial Data
              </h2>
              <FileUpload onComplete={handleUploadComplete} />
            </div>

            {reports.length > 0 && (
              <div className="card">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                    Recent Reports
                  </h2>
                  <button
                    onClick={() => router.push("/reports")}
                    className="text-xs text-brand-blue hover:text-blue-400 flex items-center gap-1"
                  >
                    View all <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
                <div className="space-y-1.5">
                  {reports.slice(0, 5).map((r) => (
                    <button
                      key={r.id}
                      onClick={() => router.push(`/reports/${r.id}`)}
                      className="w-full text-left flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/5 transition-colors"
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        r.status === "completed" ? "bg-fin-green/10 border border-fin-green/20"
                        : r.status === "failed"   ? "bg-fin-red/10 border border-fin-red/20"
                        : "bg-brand-blue/10 border border-brand-blue/20"
                      }`}>
                        <FileText className={`w-4 h-4 ${
                          r.status === "completed" ? "text-fin-green"
                          : r.status === "failed"  ? "text-fin-red"
                          : "text-brand-blue"
                        }`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-gray-200 truncate">{r.filename}</p>
                        <p className="text-xs text-gray-500">
                          {r.anomaly_count} anomalies · {r.status}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ── Main content ──────────────────────────────────────────────── */}
          <div className="xl:col-span-2 space-y-6">

            {/* Company / document banner */}
            {!loading && m.company && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="card flex flex-wrap items-center gap-4 py-3"
              >
                <div className="w-10 h-10 bg-brand-blue/20 border border-brand-blue/30 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Building2 className="w-5 h-5 text-brand-blue" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">{m.company}</p>
                  <p className="text-xs text-gray-500">{m.document_type ?? "Financial Report"}</p>
                </div>
                {m.period_1_label && (
                  <div className="flex items-center gap-2 ml-auto">
                    <Calendar className="w-3.5 h-3.5 text-gray-600" />
                    <span className="text-xs text-gray-400">
                      {m.period_2_label} → <span className="text-white font-medium">{m.period_1_label}</span>
                    </span>
                  </div>
                )}
                {m.currency && (
                  <span className="text-xs bg-brand-purple/20 text-brand-purple border border-brand-purple/30 px-2.5 py-1 rounded-full">
                    {m.currency} · {m.unit ?? ""}
                  </span>
                )}
              </motion.div>
            )}

            {/* Income statement KPI row */}
            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="card h-28 animate-pulse bg-bg-card" />
                ))}
              </div>
            ) : m.revenue != null ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <MetricsCard
                  label="Revenue"
                  value={fmt(m.revenue)}
                  unit={m.unit}
                  icon={DollarSign}
                  color="blue"
                  description={m.period_1_label ?? "Current"}
                  index={0}
                />
                <MetricsCard
                  label="Net Income"
                  value={fmt(m.net_income)}
                  unit={m.unit}
                  icon={BarChart3}
                  color={m.net_income != null && m.net_income < 0 ? "red" : "green"}
                  description={`${m.net_margin_pct != null ? m.net_margin_pct.toFixed(1) + "% margin" : ""}`}
                  index={1}
                />
                <MetricsCard
                  label="Gross Margin"
                  value={m.gross_margin_pct != null ? `${m.gross_margin_pct.toFixed(1)}%` : fmt(m.gross_margin)}
                  icon={Percent}
                  color={m.gross_margin_pct != null && m.gross_margin_pct > 40 ? "green" : m.gross_margin_pct != null && m.gross_margin_pct > 20 ? "amber" : "red"}
                  description="Revenue − Cost of Sales"
                  index={2}
                />
                <MetricsCard
                  label="Revenue Growth"
                  value={m.revenue_growth != null ? `${(m.revenue_growth * 100).toFixed(1)}%` : "N/A"}
                  icon={m.revenue_growth != null && m.revenue_growth < 0 ? TrendingDown : TrendingUp}
                  color={m.revenue_growth == null ? "blue" : m.revenue_growth < 0 ? "red" : m.revenue_growth < 0.05 ? "amber" : "green"}
                  description="Period-over-period"
                  index={3}
                />
              </div>
            ) : m.compliance_score != null ? (
              /* Fallback: show ratio cards when no income statement data */
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <MetricsCard label="Liquidity Ratio" value={m.liquidity_ratio?.toFixed(2) ?? null} icon={Droplets}
                  color={!m.liquidity_ratio ? "blue" : m.liquidity_ratio < 1 ? "red" : m.liquidity_ratio < 1.5 ? "amber" : "green"}
                  description="Current assets / liabilities" index={0} />
                <MetricsCard label="Stress Score" value={m.stress_score != null ? `${(m.stress_score * 100).toFixed(0)}%` : null} icon={AlertTriangle}
                  color={m.stress_score == null ? "blue" : m.stress_score > 0.6 ? "red" : m.stress_score > 0.3 ? "amber" : "green"}
                  description="Weighted risk index" index={1} />
                <MetricsCard label="Compliance" value={m.compliance_score ?? null} unit="/100" icon={Shield}
                  color={m.compliance_score == null ? "blue" : m.compliance_score < 60 ? "red" : m.compliance_score < 80 ? "amber" : "green"}
                  description="Heuristic score" index={2} />
                <MetricsCard label="Anomalies" value={m.anomaly_count ?? 0} icon={m.anomaly_count > 5 ? TrendingDown : TrendingUp}
                  color={!m.anomaly_count ? "green" : m.anomaly_count < 5 ? "amber" : "red"}
                  description="Isolation Forest" index={3} />
              </div>
            ) : (
              <div className="card flex flex-col items-center justify-center py-12 text-center">
                <div className="w-16 h-16 bg-brand-blue/10 border border-brand-blue/20 rounded-2xl flex items-center justify-center mb-4">
                  <TrendingUp className="w-8 h-8 text-brand-blue" />
                </div>
                <p className="text-gray-300 font-semibold">No analyses yet</p>
                <p className="text-gray-500 text-sm mt-1">Upload a financial file to see metrics here</p>
              </div>
            )}

            {/* Period comparison chart */}
            {charts.period_comparison && (
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-gray-300">Period Comparison</h3>
                  <span className="text-xs text-gray-600">{m.unit ?? ""}</span>
                </div>
                <PeriodComparison data={charts.period_comparison} unit={m.unit} />
              </div>
            )}

            {/* Revenue trend / anomaly distribution */}
            {charts.revenue_trend || charts.anomaly_distribution ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {charts.revenue_trend && (
                  <div className="card">
                    <h3 className="text-sm font-semibold text-gray-300 mb-4">Revenue Trend</h3>
                    <RevenueChart data={charts.revenue_trend} />
                  </div>
                )}
                {charts.anomaly_distribution && (
                  <div className="card">
                    <h3 className="text-sm font-semibold text-gray-300 mb-4">Anomaly Distribution</h3>
                    <AnomalyChart distribution={charts.anomaly_distribution} />
                  </div>
                )}
              </div>
            ) : null}

            {/* Executive summary */}
            {latestReport?.summary && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="card"
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-gray-300">AI Executive Summary</h3>
                  <span className="text-xs bg-brand-purple/20 text-brand-purple border border-brand-purple/30 px-2.5 py-1 rounded-full">
                    Powered by Ollama
                  </span>
                </div>
                <p className="text-sm text-gray-400 leading-relaxed">{latestReport.summary}</p>
                <button
                  onClick={() => router.push(`/reports/${latestReport.id}`)}
                  className="mt-4 text-xs text-brand-blue hover:text-blue-400 flex items-center gap-1"
                >
                  View full report <ChevronRight className="w-3 h-3" />
                </button>
              </motion.div>
            )}

          </div>
        </div>
      </main>
    </div>
  );
}

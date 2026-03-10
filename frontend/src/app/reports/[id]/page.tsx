"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import dynamic from "next/dynamic";
import Navbar from "@/components/Navbar";
import MetricsCard from "@/components/MetricsCard";
import { reportsApi } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import {
  ArrowLeft,
  Droplets,
  AlertTriangle,
  Shield,
  TrendingUp,
  TrendingDown,
  MessageSquare,
  Loader2,
  AlertCircle,
  RefreshCw,
  DollarSign,
  BarChart3,
  Percent,
  Building2,
  Calendar,
  Lightbulb,
  Coins,
  Activity,
  BookOpen,
} from "lucide-react";

const RevenueChart         = dynamic(() => import("@/components/RevenueChart"), { ssr: false });
const AnomalyChart         = dynamic(() => import("@/components/AnomalyChart"), { ssr: false });
const PeriodComparisonChart = dynamic(() => import("@/components/PeriodComparisonChart"), { ssr: false });

interface ReportDetail {
  id: string;
  filename: string;
  file_type: string;
  status: string;
  progress: number;
  row_count: number;
  col_count: number;
  anomaly_count: number;
  metrics: Record<string, any> | null;
  anomalies: any[] | null;
  charts: Record<string, any> | null;
  summary: string | null;
  column_mapping: Record<string, string> | null;
  created_at: string;
}

function fmt(val: number | null | undefined, decimals = 2): string {
  if (val == null) return "N/A";
  const abs = Math.abs(val);
  if (abs >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000)     return `${(val / 1_000).toFixed(1)}K`;
  return val.toFixed(decimals);
}

function StatRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center py-2 border-b border-white/5 last:border-0">
      <span className="text-xs text-gray-500">{label}</span>
      <span className="text-xs font-mono text-gray-200">{value}</span>
    </div>
  );
}

export default function ReportDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router  = useRouter();
  const [report, setReport]   = useState<ReportDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated()) { router.replace("/"); return; }
    load();
  }, [id, router]);

  const load = async () => {
    setLoading(true);
    try {
      const res = await reportsApi.get(id);
      setReport(res.data);
      if (res.data.status === "processing") startPolling();
    } catch { /* ignore */ }
    finally { setLoading(false); }
  };

  const startPolling = () => {
    const iv = setInterval(async () => {
      try {
        const res = await reportsApi.get(id);
        setReport(res.data);
        if (res.data.status !== "processing") clearInterval(iv);
      } catch { clearInterval(iv); }
    }, 2000);
  };

  /* ── Loading ───────────────────────────────────────────────────────────── */
  if (loading) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-brand-blue animate-spin" />
      </div>
    );
  }

  if (!report) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-fin-red mx-auto mb-4" />
          <p className="text-white font-semibold">Report not found</p>
          <button onClick={() => router.push("/reports")} className="btn-primary mt-4 text-sm">
            Back to Reports
          </button>
        </div>
      </div>
    );
  }

  /* ── Processing spinner ────────────────────────────────────────────────── */
  if (report.status === "processing") {
    return (
      <div className="min-h-screen bg-bg-primary">
        <Navbar />
        <main className="pt-24 flex items-center justify-center min-h-screen">
          <div className="card text-center max-w-md w-full mx-4">
            <Loader2 className="w-10 h-10 text-brand-blue animate-spin mx-auto mb-4" />
            <p className="text-white font-semibold text-lg">Analysis in Progress</p>
            <p className="text-gray-400 text-sm mt-1 mb-4">{report.filename}</p>
            <div className="h-2 bg-bg-secondary rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-brand-blue to-brand-purple rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${report.progress}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
            <p className="text-xs text-gray-600 mt-2">{report.progress}% complete</p>
            <p className="text-xs text-gray-600 mt-1">
              LLM is reading the document and extracting financial metrics…
            </p>
          </div>
        </main>
      </div>
    );
  }

  const m        = report.metrics  || {};
  const anomalies = report.anomalies || [];
  const charts   = report.charts   || {};
  const unit     = m.unit ?? "";

  /* ── Full report layout ────────────────────────────────────────────────── */
  return (
    <div className="min-h-screen bg-bg-primary">
      <Navbar />
      <main className="pt-24 pb-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* ── Page header ─────────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row sm:items-center gap-4 mb-6"
        >
          <button
            onClick={() => router.push("/reports")}
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors w-fit"
          >
            <ArrowLeft className="w-4 h-4" /> Reports
          </button>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-white truncate">{report.filename}</h1>
            <div className="flex items-center gap-3 mt-0.5 text-xs text-gray-500">
              <span className="uppercase">{report.file_type}</span>
              <span>·</span>
              <span>{report.row_count?.toLocaleString() ?? 0} rows</span>
              <span>·</span>
              <span>{new Date(report.created_at).toLocaleDateString()}</span>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => router.push(`/insights?report=${report.id}`)}
              className="btn-secondary flex items-center gap-2 text-sm"
            >
              <Lightbulb className="w-4 h-4" /> Insights
            </button>
            <button
              onClick={() => router.push(`/chat?report=${report.id}`)}
              className="btn-secondary flex items-center gap-2 text-sm"
            >
              <MessageSquare className="w-4 h-4" /> Ask AI
            </button>
            <button onClick={load} className="btn-secondary p-2">
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </motion.div>

        {/* ── Company / document context banner ───────────────────────────── */}
        {m.company && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="card flex flex-wrap items-center gap-4 py-3 mb-6"
          >
            <div className="w-10 h-10 bg-brand-blue/20 border border-brand-blue/30 rounded-xl flex items-center justify-center flex-shrink-0">
              <Building2 className="w-5 h-5 text-brand-blue" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">{m.company}</p>
              <p className="text-xs text-gray-500">{m.document_type ?? "Financial Report"}</p>
            </div>
            {m.period_1_label && (
              <div className="flex items-center gap-2 ml-auto flex-wrap">
                <Calendar className="w-3.5 h-3.5 text-gray-600" />
                <span className="text-xs text-gray-400">
                  {m.period_2_label && <>{m.period_2_label} → </>}
                  <span className="text-white font-medium">{m.period_1_label}</span>
                </span>
              </div>
            )}
            {m.currency && (
              <span className="text-xs bg-brand-purple/20 text-brand-purple border border-brand-purple/30 px-2.5 py-1 rounded-full">
                {m.currency}{unit ? ` · ${unit}` : ""}
              </span>
            )}
          </motion.div>
        )}

        {/* ── Income statement KPIs ───────────────────────────────────────── */}
        {m.revenue != null && (
          <section className="mb-6">
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
              Income Statement
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              <MetricsCard label="Revenue" value={fmt(m.revenue)} unit={unit}
                icon={DollarSign} color="blue"
                description={m.period_1_label ?? ""} index={0} />
              <MetricsCard label="Gross Margin" value={m.gross_margin_pct != null ? `${m.gross_margin_pct.toFixed(1)}%` : fmt(m.gross_margin)}
                icon={Percent}
                color={!m.gross_margin_pct ? "blue" : m.gross_margin_pct > 40 ? "green" : m.gross_margin_pct > 20 ? "amber" : "red"}
                description="Revenue − COGS" index={1} />
              <MetricsCard label="Operating Income" value={fmt(m.operating_income)} unit={unit}
                icon={BarChart3}
                color={m.operating_income == null ? "blue" : m.operating_income >= 0 ? "green" : "red"}
                description="Revenue − OpEx" index={2} />
              <MetricsCard label="Net Income" value={fmt(m.net_income)} unit={unit}
                icon={m.net_income != null && m.net_income < 0 ? TrendingDown : TrendingUp}
                color={m.net_income == null ? "blue" : m.net_income < 0 ? "red" : "green"}
                description={m.net_margin_pct != null ? `${m.net_margin_pct.toFixed(1)}% margin` : "Bottom line"}
                index={3} />
              {m.eps_basic != null && (
                <MetricsCard label="EPS (Basic)" value={m.eps_basic?.toFixed(2)}
                  icon={Coins}
                  color={m.eps_basic >= 0 ? "green" : "red"}
                  description={`Diluted: ${m.eps_diluted?.toFixed(2) ?? "N/A"}`} index={4} />
              )}
            </div>
          </section>
        )}

        {/* ── Financial ratios ────────────────────────────────────────────── */}
        <section className="mb-6">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
            Financial Ratios & Risk
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <MetricsCard label="Revenue Growth" value={m.revenue_growth != null ? `${(m.revenue_growth * 100).toFixed(1)}%` : null}
              icon={m.revenue_growth != null && m.revenue_growth < 0 ? TrendingDown : TrendingUp}
              color={m.revenue_growth == null ? "blue" : m.revenue_growth < 0 ? "red" : m.revenue_growth < 0.05 ? "amber" : "green"}
              description="Period-over-period" index={0} />
            <MetricsCard label="Liquidity Ratio" value={m.liquidity_ratio?.toFixed(2) ?? null}
              icon={Droplets}
              color={!m.liquidity_ratio ? "blue" : m.liquidity_ratio < 1 ? "red" : m.liquidity_ratio < 1.5 ? "amber" : "green"}
              description="Current assets ÷ liabilities" index={1} />
            <MetricsCard label="Debt Ratio" value={m.debt_ratio?.toFixed(3) ?? null}
              icon={Activity}
              color={!m.debt_ratio ? "blue" : m.debt_ratio > 0.7 ? "red" : m.debt_ratio > 0.4 ? "amber" : "green"}
              description="Total debt ÷ total assets" index={2} />
            <MetricsCard label="Compliance" value={m.compliance_score ?? null} unit="/100"
              icon={Shield}
              color={!m.compliance_score ? "blue" : m.compliance_score < 60 ? "red" : m.compliance_score < 80 ? "amber" : "green"}
              description="Heuristic score" index={3} />
          </div>
        </section>

        {/* ── Charts + right column ────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">

            {/* Period comparison grouped bar */}
            {charts.period_comparison && (
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-gray-300">Period-over-Period Comparison</h3>
                  <span className="text-xs text-gray-600">{unit}</span>
                </div>
                <PeriodComparisonChart data={charts.period_comparison} unit={unit} />
              </div>
            )}

            {/* Revenue trend */}
            {charts.revenue_trend && (
              <div className="card">
                <h3 className="text-sm font-semibold text-gray-300 mb-4">Revenue Trend</h3>
                <RevenueChart data={charts.revenue_trend} />
              </div>
            )}

            {/* Anomaly distribution */}
            {charts.anomaly_distribution && (
              <div className="card">
                <h3 className="text-sm font-semibold text-gray-300 mb-4">Anomaly Distribution</h3>
                <AnomalyChart distribution={charts.anomaly_distribution} />
              </div>
            )}

            {/* Anomaly table */}
            {anomalies.length > 0 && (
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-gray-300">
                    Detected Anomalies
                    <span className="ml-2 text-xs text-gray-600 font-normal">({anomalies.length})</span>
                  </h3>
                </div>
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {anomalies.slice(0, 20).map((a, i) => (
                    <div key={i} className="flex items-start gap-3 p-3 bg-bg-secondary rounded-xl border border-white/5">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0 mt-0.5 ${
                        a.severity === "high"   ? "badge-high" :
                        a.severity === "medium" ? "badge-medium" : "badge-low"
                      }`}>
                        {a.severity.toUpperCase()}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-gray-400">Row {a.row_index} · Score: {a.anomaly_score.toFixed(4)}</p>
                        <p className="text-xs text-gray-600 font-mono mt-1 truncate">
                          {Object.entries(a.data || {}).slice(0, 4).map(([k, v]) => `${k}: ${v}`).join(" · ")}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ── Right column ──────────────────────────────────────────────── */}
          <div className="space-y-6">

            {/* AI Executive Summary */}
            {report.summary && (
              <div className="card">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-gray-300">AI Executive Summary</h3>
                  <span className="text-xs bg-brand-purple/20 text-brand-purple border border-brand-purple/30 px-2 py-0.5 rounded-full">
                    Ollama LLM
                  </span>
                </div>
                <p className="text-sm text-gray-400 leading-relaxed">{report.summary}</p>
                <button
                  onClick={() => router.push(`/insights?report=${report.id}`)}
                  className="mt-3 text-xs text-brand-blue hover:text-blue-400 flex items-center gap-1"
                >
                  <Lightbulb className="w-3.5 h-3.5" /> Deep-dive on each metric
                </button>
              </div>
            )}

            {/* Balance sheet (if available) */}
            {(m.total_assets != null || m.current_assets != null || m.cash != null) && (
              <div className="card">
                <div className="flex items-center gap-2 mb-3">
                  <BookOpen className="w-4 h-4 text-gray-500" />
                  <h3 className="text-sm font-semibold text-gray-300">Balance Sheet</h3>
                </div>
                <div className="space-y-0.5">
                  {m.cash != null             && <StatRow label="Cash"                value={fmt(m.cash)}               />}
                  {m.current_assets != null   && <StatRow label="Current Assets"      value={fmt(m.current_assets)}     />}
                  {m.total_assets != null     && <StatRow label="Total Assets"        value={fmt(m.total_assets)}       />}
                  {m.current_liabilities != null && <StatRow label="Current Liabilities" value={fmt(m.current_liabilities)} />}
                  {m.total_liabilities != null && <StatRow label="Total Liabilities"  value={fmt(m.total_liabilities)}  />}
                  {m.total_debt != null       && <StatRow label="Total Debt"          value={fmt(m.total_debt)}         />}
                  {m.equity != null           && <StatRow label="Equity"              value={fmt(m.equity)}             />}
                </div>
              </div>
            )}

            {/* R&D / OpEx extras */}
            {(m.research_and_development != null || m.cost_of_goods_sold != null) && (
              <div className="card">
                <h3 className="text-sm font-semibold text-gray-300 mb-3">Cost Breakdown</h3>
                <div className="space-y-0.5">
                  {m.cost_of_goods_sold != null        && <StatRow label="Cost of Goods Sold" value={fmt(m.cost_of_goods_sold)}        />}
                  {m.operating_expenses != null        && <StatRow label="Operating Expenses" value={fmt(m.operating_expenses)}        />}
                  {m.research_and_development != null  && <StatRow label="R&D"                value={fmt(m.research_and_development)}  />}
                </div>
              </div>
            )}

            {/* Prior period comparison */}
            {m.revenue_prior != null && (
              <div className="card">
                <h3 className="text-sm font-semibold text-gray-300 mb-3">
                  Prior Period ({m.period_2_label ?? "Comparison"})
                </h3>
                <div className="space-y-0.5">
                  {m.revenue_prior != null          && <StatRow label="Revenue"          value={fmt(m.revenue_prior)}         />}
                  {m.gross_margin_prior != null     && <StatRow label="Gross Margin"     value={fmt(m.gross_margin_prior)}    />}
                  {m.operating_income_prior != null && <StatRow label="Operating Income" value={fmt(m.operating_income_prior)} />}
                  {m.net_income_prior != null       && <StatRow label="Net Income"       value={fmt(m.net_income_prior)}      />}
                </div>
              </div>
            )}

            {/* Stress score */}
            <div className="card">
              <h3 className="text-sm font-semibold text-gray-300 mb-3">Risk Assessment</h3>
              <div className="space-y-3">
                {[
                  { label: "Stress Score", value: m.stress_score != null ? `${(m.stress_score * 100).toFixed(0)}%` : "N/A",
                    pct: (m.stress_score ?? 0) * 100, high: 60, mid: 30 },
                ].map(({ label, value, pct, high, mid }) => (
                  <div key={label}>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-gray-500">{label}</span>
                      <span className={`font-medium ${pct > high ? "text-fin-red" : pct > mid ? "text-fin-amber" : "text-fin-green"}`}>
                        {value}
                      </span>
                    </div>
                    <div className="h-1.5 bg-bg-secondary rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${
                          pct > high ? "bg-fin-red" : pct > mid ? "bg-fin-amber" : "bg-fin-green"
                        }`}
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
                <div className="pt-1 border-t border-white/5">
                  <StatRow label="Compliance" value={`${m.compliance_score ?? "N/A"}/100`} />
                  <StatRow label="Anomalies detected" value={String(m.anomaly_count ?? 0)} />
                </div>
              </div>
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}

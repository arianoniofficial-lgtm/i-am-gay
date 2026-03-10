"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import Navbar from "@/components/Navbar";
import InsightCard, { MetricInsight } from "@/components/InsightCard";
import { reportsApi, insightsApi } from "@/lib/api";
import { isAuthenticated } from "@/lib/auth";
import {
  Lightbulb,
  FileText,
  ChevronDown,
  Loader2,
  AlertCircle,
  Sparkles,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Minus,
  DollarSign,
  BarChart3,
  Percent,
  Droplets,
  Activity,
  Shield,
  Brain,
} from "lucide-react";

// ── Metric display config ─────────────────────────────────────────────────────

const METRIC_CONFIG: Record<string, { label: string; format: (v: any) => string; icon: any }> = {
  liquidity_ratio:  { label: "Liquidity Ratio",  format: (v) => v?.toFixed(2) ?? "N/A",            icon: Droplets },
  debt_ratio:       { label: "Debt Ratio",        format: (v) => v?.toFixed(3) ?? "N/A",            icon: Activity },
  revenue_growth:   { label: "Revenue Growth",    format: (v) => v != null ? `${(v*100).toFixed(1)}%` : "N/A", icon: TrendingUp },
  gross_margin_pct: { label: "Gross Margin %",    format: (v) => v != null ? `${v.toFixed(1)}%` : "N/A", icon: Percent },
  net_margin_pct:   { label: "Net Margin %",      format: (v) => v != null ? `${v.toFixed(1)}%` : "N/A", icon: Percent },
  stress_score:     { label: "Stress Score",      format: (v) => v != null ? `${(v*100).toFixed(0)}%` : "N/A", icon: AlertCircle },
  compliance_score: { label: "Compliance Score",  format: (v) => v != null ? `${v}/100` : "N/A",   icon: Shield },
  revenue:          { label: "Revenue",           format: (v) => fmtNum(v),                          icon: DollarSign },
  net_income:       { label: "Net Income",        format: (v) => fmtNum(v),                          icon: BarChart3 },
  eps_basic:        { label: "EPS (Basic)",       format: (v) => v?.toFixed(2) ?? "N/A",            icon: TrendingUp },
};

function fmtNum(v: number | null): string {
  if (v == null) return "N/A";
  const a = Math.abs(v);
  if (a >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (a >= 1_000)     return `${(v / 1_000).toFixed(1)}K`;
  return v.toFixed(2);
}

// ── Risk matrix ───────────────────────────────────────────────────────────────

function RiskMatrix({ metrics }: { metrics: Record<string, any> }) {
  const cells = [
    {
      label: "Liquidity",
      desc: "Short-term solvency",
      value: metrics.liquidity_ratio,
      signal: !metrics.liquidity_ratio ? "neutral" : metrics.liquidity_ratio >= 2 ? "positive" : metrics.liquidity_ratio >= 1 ? "neutral" : "negative",
      display: metrics.liquidity_ratio?.toFixed(2) ?? "N/A",
    },
    {
      label: "Leverage",
      desc: "Debt burden",
      value: metrics.debt_ratio,
      signal: !metrics.debt_ratio ? "neutral" : metrics.debt_ratio <= 0.3 ? "positive" : metrics.debt_ratio <= 0.6 ? "neutral" : "negative",
      display: metrics.debt_ratio?.toFixed(2) ?? "N/A",
    },
    {
      label: "Profitability",
      desc: "Net margin",
      value: metrics.net_margin_pct,
      signal: !metrics.net_margin_pct ? "neutral" : metrics.net_margin_pct >= 15 ? "positive" : metrics.net_margin_pct >= 5 ? "neutral" : "negative",
      display: metrics.net_margin_pct != null ? `${metrics.net_margin_pct.toFixed(1)}%` : "N/A",
    },
    {
      label: "Growth",
      desc: "Revenue growth",
      value: metrics.revenue_growth,
      signal: !metrics.revenue_growth ? "neutral" : metrics.revenue_growth >= 0.1 ? "positive" : metrics.revenue_growth >= 0 ? "neutral" : "negative",
      display: metrics.revenue_growth != null ? `${(metrics.revenue_growth*100).toFixed(1)}%` : "N/A",
    },
    {
      label: "Efficiency",
      desc: "Gross margin",
      value: metrics.gross_margin_pct,
      signal: !metrics.gross_margin_pct ? "neutral" : metrics.gross_margin_pct >= 40 ? "positive" : metrics.gross_margin_pct >= 20 ? "neutral" : "negative",
      display: metrics.gross_margin_pct != null ? `${metrics.gross_margin_pct.toFixed(1)}%` : "N/A",
    },
    {
      label: "Compliance",
      desc: "Risk score",
      value: metrics.compliance_score,
      signal: !metrics.compliance_score ? "neutral" : metrics.compliance_score >= 80 ? "positive" : metrics.compliance_score >= 60 ? "neutral" : "negative",
      display: metrics.compliance_score != null ? `${metrics.compliance_score}/100` : "N/A",
    },
  ];

  const signalColor = {
    positive: "bg-fin-green/15 border-fin-green/30 text-fin-green",
    neutral:  "bg-fin-amber/15 border-fin-amber/30 text-fin-amber",
    negative: "bg-fin-red/15 border-fin-red/30 text-fin-red",
  } as const;

  const SignalIcon = { positive: TrendingUp, neutral: Minus, negative: TrendingDown } as const;

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <Brain className="w-4 h-4 text-brand-purple" />
        <h3 className="text-sm font-semibold text-gray-300">Risk Assessment Matrix</h3>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {cells.map((c) => {
          const Icon = SignalIcon[c.signal as keyof typeof SignalIcon] ?? Minus;
          return (
            <div key={c.label} className={`rounded-xl border px-4 py-3 ${signalColor[c.signal as keyof typeof signalColor]}`}>
              <div className="flex items-center gap-2 mb-1">
                <Icon className="w-3.5 h-3.5" />
                <span className="text-xs font-semibold">{c.label}</span>
              </div>
              <p className="text-lg font-bold font-mono">{c.display}</p>
              <p className="text-xs opacity-70 mt-0.5">{c.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Benchmark table ───────────────────────────────────────────────────────────

const BENCHMARKS = [
  { metric: "Liquidity Ratio",  good: "> 2.0",  ok: "1.0 – 2.0", bad: "< 1.0",  desc: "Measures ability to cover short-term debts" },
  { metric: "Debt Ratio",       good: "< 0.3",  ok: "0.3 – 0.6", bad: "> 0.6",  desc: "Higher = more leveraged / risky" },
  { metric: "Net Margin",       good: "> 15%",  ok: "5 – 15%",   bad: "< 5%",   desc: "Profitability after all expenses" },
  { metric: "Gross Margin",     good: "> 40%",  ok: "20 – 40%",  bad: "< 20%",  desc: "Revenue after direct costs" },
  { metric: "Revenue Growth",   good: "> 10%",  ok: "0 – 10%",   bad: "< 0%",   desc: "Year-over-year top-line growth" },
  { metric: "Compliance Score", good: "> 80",   ok: "60 – 80",   bad: "< 60",   desc: "Heuristic regulatory risk flag" },
];

function BenchmarkTable() {
  return (
    <div className="card overflow-x-auto">
      <div className="flex items-center gap-2 mb-4">
        <BarChart3 className="w-4 h-4 text-brand-blue" />
        <h3 className="text-sm font-semibold text-gray-300">Industry Benchmark Reference</h3>
      </div>
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-white/5">
            <th className="text-left pb-2 text-gray-500 font-medium">Metric</th>
            <th className="text-center pb-2 text-fin-green font-medium">Healthy</th>
            <th className="text-center pb-2 text-fin-amber font-medium">Caution</th>
            <th className="text-center pb-2 text-fin-red font-medium">Risk</th>
          </tr>
        </thead>
        <tbody>
          {BENCHMARKS.map((b) => (
            <tr key={b.metric} className="border-b border-white/5 last:border-0">
              <td className="py-2.5 pr-4">
                <p className="text-gray-300 font-medium">{b.metric}</p>
                <p className="text-gray-600 mt-0.5">{b.desc}</p>
              </td>
              <td className="text-center py-2.5">
                <span className="bg-fin-green/10 text-fin-green px-2 py-0.5 rounded-full">{b.good}</span>
              </td>
              <td className="text-center py-2.5">
                <span className="bg-fin-amber/10 text-fin-amber px-2 py-0.5 rounded-full">{b.ok}</span>
              </td>
              <td className="text-center py-2.5">
                <span className="bg-fin-red/10 text-fin-red px-2 py-0.5 rounded-full">{b.bad}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function InsightsPage() {
  const router       = useRouter();
  const searchParams = useSearchParams();

  const [reports,         setReports]         = useState<any[]>([]);
  const [selectedReport,  setSelectedReport]  = useState<string | null>(null);
  const [reportData,      setReportData]      = useState<any>(null);
  const [insights,        setInsights]        = useState<Record<string, MetricInsight>>({});
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightsError,   setInsightsError]   = useState<string | null>(null);
  const [showPicker,      setShowPicker]      = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) { router.replace("/"); return; }
    loadReports();
    const rp = searchParams.get("report");
    if (rp) setSelectedReport(rp);
  }, [router, searchParams]);

  useEffect(() => {
    if (selectedReport) loadReport(selectedReport);
  }, [selectedReport]);

  const loadReports = async () => {
    try {
      const res = await reportsApi.list();
      setReports(res.data.filter((r: any) => r.status === "completed"));
    } catch { /* ignore */ }
  };

  const loadReport = async (id: string) => {
    try {
      const res = await reportsApi.get(id);
      setReportData(res.data);
      setInsights({});
    } catch { /* ignore */ }
  };

  const generateInsights = async () => {
    if (!selectedReport) return;
    setInsightsLoading(true);
    setInsightsError(null);
    try {
      const res = await insightsApi.generate(selectedReport);
      setInsights(res.data.insights ?? {});
    } catch (e: any) {
      setInsightsError(e?.response?.data?.detail ?? "Failed to generate insights.");
    } finally {
      setInsightsLoading(false);
    }
  };

  const metrics = reportData?.metrics ?? {};
  const selectedName = reports.find((r) => r.id === selectedReport)?.filename;

  const availableMetrics = Object.entries(METRIC_CONFIG).filter(
    ([key]) => metrics[key] != null
  );

  return (
    <div className="min-h-screen bg-bg-primary">
      <Navbar />
      <main className="pt-24 pb-12 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-8"
        >
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <div className="w-8 h-8 bg-brand-purple/20 border border-brand-purple/30 rounded-lg flex items-center justify-center">
                <Lightbulb className="w-4 h-4 text-brand-purple" />
              </div>
              <h1 className="text-2xl font-bold text-white">Insights</h1>
            </div>
            <p className="text-gray-500 text-sm">
              Deep-dive: how each metric is calculated, why it matters, and what to do about it
            </p>
          </div>
        </motion.div>

        {/* ── Report picker ────────────────────────────────────────────────── */}
        <div className="card mb-6">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-brand-blue/20 border border-brand-blue/30 rounded-xl flex items-center justify-center">
                <FileText className="w-4 h-4 text-brand-blue" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Analysing report</p>
                <p className="text-sm font-semibold text-white truncate max-w-xs">
                  {selectedName ?? "None selected"}
                </p>
              </div>
            </div>

            <div className="flex gap-2 flex-wrap">
              {/* Report selector dropdown */}
              <div className="relative">
                <button
                  onClick={() => setShowPicker(!showPicker)}
                  className="btn-secondary flex items-center gap-2 text-sm py-2 px-3"
                >
                  Change report
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showPicker ? "rotate-180" : ""}`} />
                </button>
                {showPicker && (
                  <div className="absolute right-0 top-full mt-1 w-72 bg-bg-card border border-white/10 rounded-xl shadow-2xl z-50 overflow-hidden max-h-64 overflow-y-auto">
                    {reports.length === 0 ? (
                      <p className="px-4 py-3 text-sm text-gray-500">No completed reports</p>
                    ) : reports.map((r) => (
                      <button
                        key={r.id}
                        onClick={() => { setSelectedReport(r.id); setShowPicker(false); }}
                        className={`w-full text-left px-4 py-2.5 text-sm hover:bg-white/5 transition-colors truncate ${
                          selectedReport === r.id ? "text-brand-blue" : "text-gray-400"
                        }`}
                      >
                        {r.filename}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Generate button */}
              {selectedReport && (
                <button
                  onClick={generateInsights}
                  disabled={insightsLoading}
                  className="btn-primary flex items-center gap-2 text-sm"
                >
                  {insightsLoading
                    ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating…</>
                    : Object.keys(insights).length > 0
                    ? <><RefreshCw className="w-4 h-4" /> Regenerate</>
                    : <><Sparkles className="w-4 h-4" /> Generate Insights</>
                  }
                </button>
              )}
            </div>
          </div>

          {insightsError && (
            <p className="mt-3 text-xs text-fin-red flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5" /> {insightsError}
            </p>
          )}
        </div>

        {!selectedReport ? (
          <div className="card flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 bg-brand-purple/10 border border-brand-purple/20 rounded-2xl flex items-center justify-center mb-4">
              <Lightbulb className="w-8 h-8 text-brand-purple" />
            </div>
            <p className="text-gray-300 font-semibold">Select a report to get started</p>
            <p className="text-gray-500 text-sm mt-1 max-w-xs">
              Choose a completed analysis from the dropdown above, then click "Generate Insights"
            </p>
          </div>
        ) : (
          <div className="space-y-6">

            {/* Company + period context */}
            {metrics.company && (
              <div className="card py-3 flex flex-wrap items-center gap-3">
                <p className="text-sm font-bold text-white">{metrics.company}</p>
                <span className="text-xs text-gray-500">{metrics.document_type}</span>
                {metrics.period_1_label && (
                  <span className="text-xs bg-brand-blue/20 text-brand-blue border border-brand-blue/30 px-2.5 py-1 rounded-full ml-auto">
                    {metrics.period_1_label}
                  </span>
                )}
              </div>
            )}

            {/* Risk matrix — always shown when report loaded */}
            {reportData && <RiskMatrix metrics={metrics} />}

            {/* Metric insight cards */}
            {availableMetrics.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-4 h-4 text-brand-blue" />
                  <h2 className="text-sm font-semibold text-gray-300">Metric Deep-Dives</h2>
                  {Object.keys(insights).length === 0 && !insightsLoading && (
                    <span className="text-xs text-gray-600 ml-1">
                      — click "Generate Insights" for LLM explanations
                    </span>
                  )}
                  {insightsLoading && (
                    <span className="text-xs text-brand-blue ml-1 flex items-center gap-1.5">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      LLM is analysing your metrics…
                    </span>
                  )}
                </div>
                <div className="space-y-2">
                  {availableMetrics.map(([key, cfg]) => (
                    <InsightCard
                      key={key}
                      metricKey={key}
                      label={cfg.label}
                      value={cfg.format(metrics[key])}
                      insight={insights[key] ?? null}
                      loading={insightsLoading}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Benchmark reference */}
            <BenchmarkTable />

            {/* How-it-works explainer */}
            <div className="card">
              <div className="flex items-center gap-2 mb-4">
                <Brain className="w-4 h-4 text-brand-purple" />
                <h3 className="text-sm font-semibold text-gray-300">How FinTelligence Analyses Your Documents</h3>
              </div>
              <div className="grid sm:grid-cols-2 gap-4 text-xs text-gray-400">
                {[
                  { step: "1", title: "Document Ingestion", desc: "PDFs are parsed with PyMuPDF. Digital PDFs use native table extraction; scanned documents use the vision LLM to read images." },
                  { step: "2", title: "LLM Metric Extraction", desc: "Raw document text is sent to a local Ollama LLM (llama3.1:8b). The model identifies revenue, income, assets, periods, and more from free-form text — no hardcoded rules." },
                  { step: "3", title: "Ratio Computation", desc: "Derived metrics (liquidity ratio, debt ratio, margins, growth rates) are computed deterministically from the LLM-extracted raw figures." },
                  { step: "4", title: "Anomaly Detection", desc: "Isolation Forest (scikit-learn) scans tabular data for statistical outliers, flagging rows that deviate significantly from the pattern." },
                  { step: "5", title: "RAG Indexing", desc: "The report summary and metrics are embedded and stored in ChromaDB. The AI chat uses retrieval-augmented generation to answer questions in context." },
                  { step: "6", title: "Insight Generation", desc: "On demand, the LLM generates per-metric explanations tailored to the actual values in your report — not generic templates." },
                ].map(({ step, title, desc }) => (
                  <div key={step} className="flex gap-3">
                    <div className="w-6 h-6 bg-brand-blue/20 border border-brand-blue/30 rounded-lg flex items-center justify-center text-xs font-bold text-brand-blue flex-shrink-0 mt-0.5">
                      {step}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-300 mb-0.5">{title}</p>
                      <p className="leading-relaxed">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}
      </main>
    </div>
  );
}

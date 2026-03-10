"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, TrendingUp, TrendingDown, Minus, BookOpen, Calculator, Target, Lightbulb } from "lucide-react";
import { clsx } from "clsx";

export interface MetricInsight {
  definition: string;
  formula: string;
  interpretation: string;
  signal: "positive" | "negative" | "neutral";
  recommendation: string;
}

interface Props {
  metricKey: string;
  label: string;
  value: string | number | null;
  insight: MetricInsight | null;
  loading?: boolean;
}

const SIGNAL_CONFIG = {
  positive: {
    icon: TrendingUp,
    color: "text-fin-green",
    bg: "bg-fin-green/10 border-fin-green/20",
    badge: "bg-fin-green/15 text-fin-green border border-fin-green/30",
    label: "Positive",
  },
  negative: {
    icon: TrendingDown,
    color: "text-fin-red",
    bg: "bg-fin-red/10 border-fin-red/20",
    badge: "bg-fin-red/15 text-fin-red border border-fin-red/30",
    label: "Risk Signal",
  },
  neutral: {
    icon: Minus,
    color: "text-fin-amber",
    bg: "bg-fin-amber/10 border-fin-amber/20",
    badge: "bg-fin-amber/15 text-fin-amber border border-fin-amber/30",
    label: "Neutral",
  },
};

export default function InsightCard({ metricKey, label, value, insight, loading }: Props) {
  const [open, setOpen] = useState(false);

  const signal = insight?.signal ?? "neutral";
  const cfg = SIGNAL_CONFIG[signal] || SIGNAL_CONFIG.neutral;
  const SignalIcon = cfg.icon;

  return (
    <div className={clsx(
      "rounded-2xl border transition-all duration-200",
      open ? "bg-bg-card border-brand-blue/30" : "bg-bg-card border-white/5 hover:border-white/10"
    )}>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-4 p-4 text-left"
      >
        <div className={clsx("w-10 h-10 rounded-xl border flex items-center justify-center flex-shrink-0", cfg.bg)}>
          <SignalIcon className={clsx("w-5 h-5", cfg.color)} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-gray-200">{label}</p>
            {insight && (
              <span className={clsx("text-xs px-2 py-0.5 rounded-full font-medium", cfg.badge)}>
                {cfg.label}
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-0.5 font-mono">{value ?? "N/A"}</p>
        </div>

        {loading ? (
          <div className="w-4 h-4 border-2 border-brand-blue/40 border-t-brand-blue rounded-full animate-spin flex-shrink-0" />
        ) : insight ? (
          <ChevronDown
            className={clsx("w-4 h-4 text-gray-500 flex-shrink-0 transition-transform", open && "rotate-180")}
          />
        ) : (
          <span className="text-xs text-gray-600 flex-shrink-0">No data</span>
        )}
      </button>

      <AnimatePresence>
        {open && insight && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-3 border-t border-white/5 pt-3">
              <InfoRow icon={BookOpen} label="Definition" value={insight.definition} />
              <InfoRow icon={Calculator} label="Formula" value={insight.formula} mono />
              <InfoRow icon={Target} label="Interpretation" value={insight.interpretation} />
              <InfoRow icon={Lightbulb} label="Recommendation" value={insight.recommendation} highlight />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
  mono,
  highlight,
}: {
  icon: any;
  label: string;
  value: string;
  mono?: boolean;
  highlight?: boolean;
}) {
  return (
    <div className="flex gap-3">
      <div className="w-6 h-6 bg-white/5 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
        <Icon className="w-3.5 h-3.5 text-gray-500" />
      </div>
      <div>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-0.5">{label}</p>
        <p className={clsx(
          "text-xs leading-relaxed",
          mono ? "font-mono text-brand-blue" : "text-gray-300",
          highlight && "text-fin-green"
        )}>
          {value}
        </p>
      </div>
    </div>
  );
}

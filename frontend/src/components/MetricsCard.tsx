"use client";

import { motion } from "framer-motion";
import { LucideIcon } from "lucide-react";

interface Props {
  label: string;
  value: string | number | null;
  unit?: string;
  icon: LucideIcon;
  trend?: "up" | "down" | "neutral";
  color?: "blue" | "green" | "red" | "amber" | "purple";
  description?: string;
  index?: number;
}

const colorMap = {
  blue: { bg: "bg-brand-blue/10", border: "border-brand-blue/20", text: "text-brand-blue", value: "text-brand-blue" },
  green: { bg: "bg-fin-green/10", border: "border-fin-green/20", text: "text-fin-green", value: "text-fin-green" },
  red: { bg: "bg-fin-red/10", border: "border-fin-red/20", text: "text-fin-red", value: "text-fin-red" },
  amber: { bg: "bg-fin-amber/10", border: "border-fin-amber/20", text: "text-fin-amber", value: "text-fin-amber" },
  purple: { bg: "bg-brand-purple/10", border: "border-brand-purple/20", text: "text-brand-purple", value: "text-brand-purple" },
};

export default function MetricsCard({
  label,
  value,
  unit,
  icon: Icon,
  color = "blue",
  description,
  index = 0,
}: Props) {
  const c = colorMap[color];
  const displayValue = value === null || value === undefined ? "N/A" : value;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.07 }}
      className="metric-card"
    >
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 ${c.bg} border ${c.border} rounded-xl flex items-center justify-center`}>
          <Icon className={`w-5 h-5 ${c.text}`} />
        </div>
      </div>
      <div className="mt-3">
        <p className={`text-2xl font-bold ${c.value}`}>
          {displayValue}
          {unit && <span className="text-sm text-gray-500 font-normal ml-1">{unit}</span>}
        </p>
        <p className="text-sm font-medium text-gray-300 mt-1">{label}</p>
        {description && <p className="text-xs text-gray-500 mt-0.5">{description}</p>}
      </div>
    </motion.div>
  );
}

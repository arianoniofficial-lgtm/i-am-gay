"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

interface ComparisonData {
  labels: string[];
  period_1: { label: string; values: number[] };
  period_2: { label: string; values: number[] };
}

interface Props {
  data: ComparisonData;
  unit?: string;
}

function formatValue(value: number, unit?: string) {
  const abs = Math.abs(value);
  let formatted: string;
  if (abs >= 1_000_000) {
    formatted = `${(value / 1_000_000).toFixed(1)}M`;
  } else if (abs >= 1_000) {
    formatted = `${(value / 1_000).toFixed(1)}K`;
  } else {
    formatted = value.toFixed(1);
  }
  return unit ? `${formatted} ${unit}` : formatted;
}

const CustomTooltip = ({ active, payload, label, unit }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#1a1f2e] border border-white/10 rounded-xl px-4 py-3 shadow-2xl text-sm">
      <p className="font-semibold text-white mb-2">{label}</p>
      {payload.map((entry: any) => (
        <div key={entry.name} className="flex items-center gap-2 text-xs mb-1">
          <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: entry.fill }} />
          <span className="text-gray-400">{entry.name}:</span>
          <span className="font-mono text-white ml-auto pl-4">
            {formatValue(entry.value, unit)}
          </span>
        </div>
      ))}
    </div>
  );
};

export default function PeriodComparisonChart({ data, unit }: Props) {
  const chartData = data.labels.map((label, i) => ({
    name: label,
    [data.period_2.label]: data.period_2.values[i] ?? 0,
    [data.period_1.label]: data.period_1.values[i] ?? 0,
  }));

  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={chartData} barCategoryGap="30%" barGap={4}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
        <XAxis
          dataKey="name"
          tick={{ fill: "#6b7280", fontSize: 11 }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fill: "#6b7280", fontSize: 10 }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => formatValue(v)}
          width={48}
        />
        <Tooltip content={<CustomTooltip unit={unit} />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
        <Legend
          wrapperStyle={{ fontSize: 11, color: "#9ca3af", paddingTop: 12 }}
        />
        <Bar dataKey={data.period_2.label} fill="#334155" radius={[4, 4, 0, 0]} />
        <Bar dataKey={data.period_1.label} fill="#3b82f6" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

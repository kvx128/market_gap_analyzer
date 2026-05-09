"use client";

import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { formatCurrency } from "./KpiCard";

interface ProductEstimate {
  rank: number;
  title: string;
  unitsPerDay: number;
  monthlyRevenue: number;
}

interface RevenueChartProps {
  products: ProductEstimate[];
  currencySymbol: string;
  currency: string;
}

const GOLD = "#C9A84C";
const GREEN = "#4ADE80";
const AXIS_COLOR = "rgba(245,245,247,0.25)";
const GRID_COLOR = "rgba(245,245,247,0.04)";

// Custom tooltip
function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload;
  if (!d) return null;

  return (
    <div className="bg-[#111] border border-border/50 rounded-lg px-4 py-3 text-xs shadow-xl max-w-[220px]">
      <p className="font-mono text-foreground/40 uppercase tracking-widest text-[8px] mb-1">Rank #{d.rank}</p>
      <p className="text-foreground/80 font-light leading-snug mb-2">{d.fullTitle}</p>
      {payload.map((entry: any) => (
        <div key={entry.dataKey} className="flex justify-between gap-4 mt-1">
          <span className="font-mono text-[9px] uppercase tracking-widest" style={{ color: entry.color }}>
            {entry.name}
          </span>
          <span className="font-mono text-foreground/70">{entry.value?.toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
}

export default function RevenueChart({ products, currencySymbol, currency }: RevenueChartProps) {
  const data = products.map((p) => ({
    rank: p.rank,
    label: `#${p.rank}`,
    fullTitle: p.title,
    revenue: p.monthlyRevenue,
    units: p.unitsPerDay,
  }));

  const maxRevenue = Math.max(...data.map((d) => d.revenue), 1);
  const maxUnits   = Math.max(...data.map((d) => d.units),   1);

  function fmtRev(v: number) { return formatCurrency(v, currencySymbol, currency); }
  function fmtUnits(v: number) { return v.toLocaleString(); }

  return (
    <div className="border border-border/40 bg-white/[0.02] rounded-lg p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-[9px] font-mono text-foreground/30 uppercase tracking-[0.2em]">Revenue vs Volume</p>
          <p className="text-base font-light text-foreground/80">Monthly Revenue by Rank</p>
        </div>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 text-[9px] font-mono text-foreground/40 uppercase tracking-widest">
            <span className="w-3 h-2 rounded-sm" style={{ background: GOLD }} />Monthly Rev
          </span>
          <span className="flex items-center gap-1.5 text-[9px] font-mono text-foreground/40 uppercase tracking-widest">
            <span className="w-3 h-0.5 rounded" style={{ background: GREEN }} />Units/Day
          </span>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={280}>
        <ComposedChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: AXIS_COLOR, fontSize: 10, fontFamily: "monospace" }}
            axisLine={{ stroke: GRID_COLOR }}
            tickLine={false}
          />
          <YAxis
            yAxisId="revenue"
            orientation="left"
            tickFormatter={fmtRev}
            tick={{ fill: AXIS_COLOR, fontSize: 9, fontFamily: "monospace" }}
            axisLine={false}
            tickLine={false}
            domain={[0, maxRevenue * 1.1]}
          />
          <YAxis
            yAxisId="units"
            orientation="right"
            tickFormatter={fmtUnits}
            tick={{ fill: AXIS_COLOR, fontSize: 9, fontFamily: "monospace" }}
            axisLine={false}
            tickLine={false}
            domain={[0, maxUnits * 1.2]}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.02)" }} />
          <Bar
            yAxisId="revenue"
            dataKey="revenue"
            name="Monthly Rev"
            fill={GOLD}
            fillOpacity={0.65}
            radius={[2, 2, 0, 0]}
          />
          <Line
            yAxisId="units"
            type="monotone"
            dataKey="units"
            name="Units/Day"
            stroke={GREEN}
            strokeWidth={1.5}
            dot={{ fill: GREEN, r: 3, strokeWidth: 0 }}
            activeDot={{ r: 5, fill: GREEN }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

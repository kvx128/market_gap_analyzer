"use client";

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface ProductEstimate {
  rank: number;
  title: string;
  revenueShare: number;
  monthlyRevenue: number;
}

interface RevenueDonutProps {
  products: ProductEstimate[];
}

// Aura dark palette — cycling gold→green→neutral shades
const PALETTE = [
  "#C9A84C", "#E8C96A", "#A07830",
  "#4ADE80", "#22c55e", "#16a34a",
  "#64748b", "#94a3b8", "#475569", "#334155",
];

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0];
  return (
    <div className="bg-[#111] border border-border/50 rounded-lg px-4 py-3 text-xs shadow-xl max-w-[200px]">
      <p className="font-mono text-[8px] uppercase tracking-widest mb-1" style={{ color: d.payload.color }}>
        Rank #{d.payload.rank}
      </p>
      <p className="text-foreground/70 font-light leading-snug text-[11px] mb-1">{d.payload.title}</p>
      <p className="font-mono text-foreground/50">{d.value.toFixed(1)}% of top-10 revenue</p>
    </div>
  );
}

function CustomLabel({ cx, cy, midAngle, innerRadius, outerRadius, index, value }: any) {
  if (value < 5) return null; // skip tiny slices
  const RADIAN = Math.PI / 180;
  const r = innerRadius + (outerRadius - innerRadius) * 0.55;
  const x = cx + r * Math.cos(-midAngle * RADIAN);
  const y = cy + r * Math.sin(-midAngle * RADIAN);
  return (
    <text x={x} y={y} fill="rgba(245,245,247,0.5)" textAnchor="middle" dominantBaseline="central" fontSize={9} fontFamily="monospace">
      {`${value.toFixed(0)}%`}
    </text>
  );
}

export default function RevenueDonut({ products }: RevenueDonutProps) {
  const withRevenue = products.filter((p) => p.revenueShare > 0);

  const data = withRevenue.map((p, i) => ({
    rank: p.rank,
    title: p.title.length > 28 ? p.title.slice(0, 28) + "…" : p.title,
    value: p.revenueShare,
    color: PALETTE[i % PALETTE.length],
  }));

  return (
    <div className="border border-border/40 bg-white/[0.02] rounded-lg p-5 flex flex-col h-full">
      <div className="mb-4">
        <p className="text-[9px] font-mono text-foreground/30 uppercase tracking-[0.2em]">Revenue Distribution</p>
        <p className="text-base font-light text-foreground/80">Top-10 Revenue Share</p>
      </div>

      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={65}
            outerRadius={95}
            paddingAngle={2}
            dataKey="value"
            labelLine={false}
            label={CustomLabel}
          >
            {data.map((entry, i) => (
              <Cell key={i} fill={entry.color} fillOpacity={0.8} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
        </PieChart>
      </ResponsiveContainer>

      {/* Legend */}
      <div className="mt-3 grid grid-cols-1 gap-1 max-h-36 overflow-y-auto">
        {data.map((d, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: d.color }} />
            <span className="text-[9px] font-mono text-foreground/35 truncate"># {d.rank} {d.title}</span>
            <span className="text-[9px] font-mono text-foreground/50 ml-auto flex-shrink-0">{d.value.toFixed(1)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

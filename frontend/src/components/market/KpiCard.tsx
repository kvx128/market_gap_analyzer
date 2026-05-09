"use client";

/** Formats a raw number into a currency string using Indian (L/Cr) or international (K/M/B) system. */
export function formatCurrency(value: number, symbol: string, currency: string): string {
  if (value <= 0) return `${symbol}0`;

  const isINR = currency === "INR";

  if (isINR) {
    if (value >= 10_000_000) return `${symbol}${(value / 10_000_000).toFixed(2)} Cr`;
    if (value >= 100_000)    return `${symbol}${(value / 100_000).toFixed(2)} L`;
    return `${symbol}${Math.round(value).toLocaleString("en-IN")}`;
  }

  // International
  if (value >= 1_000_000_000) return `${symbol}${(value / 1_000_000_000).toFixed(2)}B`;
  if (value >= 1_000_000)     return `${symbol}${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000)         return `${symbol}${(value / 1_000).toFixed(1)}K`;
  return `${symbol}${Math.round(value).toLocaleString()}`;
}

interface KpiCardProps {
  label: string;
  value: string;
  sub?: string;
  badge?: string;
  badgeColor?: "gold" | "green" | "blue" | "red" | "muted";
  hint?: string;
}

const BADGE_STYLES: Record<string, string> = {
  gold:  "bg-amber-500/10 text-amber-400/80 border-amber-400/20",
  green: "bg-green-500/10 text-green-400/80 border-green-400/20",
  blue:  "bg-blue-500/10  text-blue-400/80  border-blue-400/20",
  red:   "bg-red-500/10   text-red-400/80   border-red-400/20",
  muted: "bg-white/5      text-foreground/30 border-border/20",
};

export default function KpiCard({ label, value, sub, badge, badgeColor = "muted", hint }: KpiCardProps) {
  return (
    <div className="border border-border/40 bg-white/[0.02] rounded-lg p-5 hover:border-border/70 transition-all duration-300 flex flex-col gap-2">
      <p className="text-[9px] font-mono text-foreground/35 uppercase tracking-[0.2em]">{label}</p>

      <p className="text-2xl font-light text-foreground tracking-wide leading-tight">{value}</p>

      {sub && (
        <p className="text-xs text-foreground/45 font-light leading-snug">{sub}</p>
      )}

      {badge && (
        <span className={`self-start text-[9px] font-mono border px-2 py-0.5 rounded-sm uppercase tracking-widest ${BADGE_STYLES[badgeColor]}`}>
          {badge}
        </span>
      )}

      {hint && (
        <p className="text-[9px] font-mono text-foreground/20 uppercase tracking-widest mt-auto pt-1 border-t border-border/10">
          {hint}
        </p>
      )}
    </div>
  );
}

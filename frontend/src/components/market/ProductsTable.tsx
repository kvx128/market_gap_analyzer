"use client";

import { formatCurrency } from "./KpiCard";

interface ProductEstimate {
  rank: number;
  title: string;
  price: number;
  rating: number;
  reviews: number;
  unitsPerDay: number;
  monthlyRevenue: number;
  annualRevenue: number;
  revenueShare: number;
  modelUsed: string;
}

interface ProductsTableProps {
  products: ProductEstimate[];
  currencySymbol: string;
  currency: string;
}

function StarRating({ rating }: { rating: number }) {
  const full = Math.round(rating);
  return (
    <span className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={`text-[10px] ${i <= full ? "text-amber-400" : "text-foreground/15"}`}>★</span>
      ))}
      <span className="text-[9px] font-mono text-foreground/35 ml-1">{rating.toFixed(1)}</span>
    </span>
  );
}

function ReviewCount({ n }: { n: number }) {
  if (n >= 100_000) return <span>{(n / 100_000).toFixed(1)}L</span>;
  if (n >= 1_000) return <span>{(n / 1_000).toFixed(1)}K</span>;
  return <span>{n}</span>;
}

function ShareBar({ pct }: { pct: number }) {
  const w = Math.min(100, Math.max(0, pct));
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-[3px] bg-white/5 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full"
          style={{
            width: `${w}%`,
            background: w > 25
              ? "linear-gradient(90deg, #C9A84C, #E8C96A)"
              : "linear-gradient(90deg, #4ADE80, #22c55e)",
          }}
        />
      </div>
      <span className="text-[9px] font-mono text-foreground/40 w-8 text-right">{pct.toFixed(1)}%</span>
    </div>
  );
}

export default function ProductsTable({ products, currencySymbol, currency }: ProductsTableProps) {
  const topRevenue = Math.max(...products.map((p) => p.monthlyRevenue));

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[860px] border-collapse">
        <thead>
          <tr className="border-b border-border/30">
            {["Rank", "Product", "Price", "Rating", "Reviews", "Units/Day", "Monthly Rev", "Revenue Share"].map((h) => (
              <th key={h} className="pb-3 text-[9px] font-mono text-foreground/30 uppercase tracking-[0.15em] text-left pr-4 whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {products.map((p) => {
            const isTop = p.monthlyRevenue === topRevenue && topRevenue > 0;
            return (
              <tr
                key={p.rank}
                className={`border-b border-border/10 transition-colors group ${isTop ? "bg-amber-500/[0.03]" : "hover:bg-white/[0.015]"}`}
              >
                {/* Rank */}
                <td className="py-3 pr-4">
                  <span className={`text-[11px] font-mono ${isTop ? "text-amber-400/80" : "text-foreground/35"}`}>
                    #{p.rank}
                  </span>
                </td>

                {/* Title */}
                <td className="py-3 pr-6 max-w-[240px]">
                  <p className="text-sm font-light text-foreground/80 truncate group-hover:text-foreground transition-colors" title={p.title}>
                    {p.title}
                  </p>
                  <span className="text-[8px] font-mono text-foreground/20 uppercase tracking-widest">{p.modelUsed}</span>
                </td>

                {/* Price */}
                <td className="py-3 pr-4">
                  {p.price > 0 ? (
                    <span className="text-sm font-light text-foreground/70">
                      {currencySymbol}{p.price.toLocaleString("en-IN")}
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono text-foreground/20">—</span>
                  )}
                </td>

                {/* Rating */}
                <td className="py-3 pr-4">
                  <StarRating rating={p.rating} />
                </td>

                {/* Reviews */}
                <td className="py-3 pr-4">
                  <span className="text-sm font-light text-foreground/60">
                    <ReviewCount n={p.reviews} />
                  </span>
                </td>

                {/* Units/Day */}
                <td className="py-3 pr-4">
                  <span className="text-sm font-mono text-foreground/60">{p.unitsPerDay.toLocaleString()}</span>
                </td>

                {/* Monthly Rev */}
                <td className="py-3 pr-4">
                  <span className={`text-sm font-light ${isTop ? "text-amber-400" : "text-foreground/70"}`}>
                    {p.monthlyRevenue > 0 ? formatCurrency(p.monthlyRevenue, currencySymbol, currency) : "—"}
                  </span>
                </td>

                {/* Share */}
                <td className="py-3 min-w-[110px]">
                  <ShareBar pct={p.revenueShare} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

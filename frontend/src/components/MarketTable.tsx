"use client";

import { ExternalLink } from "lucide-react";

export interface MarketProduct {
  title: string;
  price: string;
  estRevenue: string;
  reviewCount?: number;
  rating?: number;
  imageUrl?: string;
  productUrl?: string;
  aestheticScore?: number;
}

interface MarketTableProps {
  data: MarketProduct[];
  targetTitle?: string;
}

function AestheticBar({ score }: { score: number }) {
  const pct = (score / 10) * 100;
  const color =
    score >= 8
      ? "bg-green-400"
      : score >= 5
      ? "bg-amber-400"
      : "bg-red-400";

  return (
    <div className="flex items-center gap-2 w-full">
      <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className={`text-[10px] font-mono tabular-nums w-4 ${
        score >= 8 ? "text-green-400" : score >= 5 ? "text-amber-400" : "text-red-400"
      }`}>
        {score}
      </span>
    </div>
  );
}

function StarRating({ rating }: { rating: number }) {
  return (
    <span className="text-amber-400 font-mono text-xs">
      ★ <span className="text-foreground/70">{rating.toFixed(1)}</span>
    </span>
  );
}

export default function MarketTable({ data, targetTitle }: MarketTableProps) {
  if (!data || data.length === 0) {
    return (
      <p className="text-foreground/30 font-mono text-xs text-center py-8">
        No competitor data available.
      </p>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="border-b border-border/40">
            <th className="text-left py-3 px-2 text-[9px] font-mono text-foreground/35 uppercase tracking-[0.18em] w-8">#</th>
            <th className="text-left py-3 px-2 text-[9px] font-mono text-foreground/35 uppercase tracking-[0.18em]">Product</th>
            <th className="text-right py-3 px-2 text-[9px] font-mono text-foreground/35 uppercase tracking-[0.18em]">Price</th>
            <th className="text-right py-3 px-2 text-[9px] font-mono text-foreground/35 uppercase tracking-[0.18em]">Rating</th>
            <th className="text-right py-3 px-2 text-[9px] font-mono text-foreground/35 uppercase tracking-[0.18em] hidden sm:table-cell">Reviews</th>
            <th className="text-right py-3 px-2 text-[9px] font-mono text-foreground/35 uppercase tracking-[0.18em]">Est. Revenue</th>
            <th className="text-left py-3 px-2 text-[9px] font-mono text-foreground/35 uppercase tracking-[0.18em] w-28">Aesthetic</th>
          </tr>
        </thead>
        <tbody>
          {data.map((product, i) => {
            const isGap =
              targetTitle &&
              product.title.toLowerCase().includes(targetTitle.toLowerCase().split(" ")[0]);
            const score = product.aestheticScore ?? 5;
            const rating = product.rating ?? 0;
            const reviewCount = product.reviewCount ?? 0;

            return (
              <tr
                key={i}
                className={`border-b border-border/20 group transition-colors duration-200 ${
                  isGap
                    ? "bg-amber-500/[0.06] hover:bg-amber-500/[0.10]"
                    : "hover:bg-white/[0.02]"
                }`}
              >
                {/* Rank */}
                <td className="py-3.5 px-2 text-[11px] font-mono text-foreground/25 tabular-nums">
                  {i + 1}
                </td>

                {/* Product name + gap badge + link */}
                <td className="py-3.5 px-2">
                  <div className="flex items-start gap-2 max-w-xs">
                    <div className="flex-1 min-w-0">
                      {product.productUrl ? (
                        <a
                          href={product.productUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-foreground/80 hover:text-foreground font-light leading-tight truncate block transition-colors group/link"
                          title={product.title}
                        >
                          <span className="truncate">{product.title}</span>
                          <ExternalLink className="inline-block w-2.5 h-2.5 ml-1 opacity-0 group-hover/link:opacity-60 transition-opacity" />
                        </a>
                      ) : (
                        <span className="text-foreground/80 font-light leading-tight truncate block" title={product.title}>
                          {product.title}
                        </span>
                      )}
                      {isGap && (
                        <span className="inline-block mt-1 text-[8px] font-mono text-amber-400/80 border border-amber-400/30 px-1.5 py-0.5 rounded-sm uppercase tracking-widest">
                          ⚡ Gap
                        </span>
                      )}
                    </div>
                  </div>
                </td>

                {/* Price */}
                <td className="py-3.5 px-2 text-right font-mono text-xs text-foreground/70 tabular-nums whitespace-nowrap">
                  {product.price}
                </td>

                {/* Rating */}
                <td className="py-3.5 px-2 text-right">
                  {rating > 0 ? (
                    <StarRating rating={rating} />
                  ) : (
                    <span className="text-foreground/20 font-mono text-xs">—</span>
                  )}
                </td>

                {/* Reviews */}
                <td className="py-3.5 px-2 text-right font-mono text-xs text-foreground/40 tabular-nums hidden sm:table-cell whitespace-nowrap">
                  {reviewCount > 0
                    ? reviewCount.toLocaleString("en-IN")
                    : <span className="text-foreground/20">—</span>}
                </td>

                {/* Est. Revenue */}
                <td className="py-3.5 px-2 text-right font-mono text-xs text-foreground/60 tabular-nums whitespace-nowrap">
                  {product.estRevenue}
                </td>

                {/* Aesthetic score bar */}
                <td className="py-3.5 px-2 w-28">
                  <AestheticBar score={score} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <p className="text-[9px] font-mono text-foreground/20 text-right mt-3 uppercase tracking-widest">
        Est. Revenue = reviews × 75 × price
      </p>
    </div>
  );
}

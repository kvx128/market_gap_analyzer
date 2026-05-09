"use client";

import { formatCurrency } from "./KpiCard";

interface ProductEstimate {
  rank: number;
  title: string;
  price: number;
  rating: number;
  reviews: number;
  monthlyRevenue: number;
}

interface KeyInsightsProps {
  products: ProductEstimate[];
  topProductTitle: string;
  topProductRevenue: number;
  currencySymbol: string;
  currency: string;
  algebraicBeta: number;
  algebraicMaxRank: number;
  algebraicMultiplier: number;
}

interface InsightCardProps {
  icon: string;
  label: string;
  title: string;
  value: string;
  detail: string;
  accentClass: string;
}

function InsightCard({ icon, label, title, value, detail, accentClass }: InsightCardProps) {
  return (
    <div className="border border-border/40 bg-white/[0.02] rounded-lg p-5 flex flex-col gap-3 hover:border-border/70 transition-all">
      <div className="flex items-center gap-2">
        <span className="text-lg">{icon}</span>
        <span className="text-[9px] font-mono text-foreground/30 uppercase tracking-[0.15em]">{label}</span>
      </div>
      <div>
        <p className="text-sm font-light text-foreground/60 mb-1 truncate" title={title}>{title}</p>
        <p className={`text-xl font-light ${accentClass}`}>{value}</p>
      </div>
      <p className="text-[10px] font-mono text-foreground/30 leading-relaxed">{detail}</p>
    </div>
  );
}

export default function KeyInsights({
  products,
  topProductTitle,
  topProductRevenue,
  currencySymbol,
  currency,
  algebraicBeta,
  algebraicMaxRank,
  algebraicMultiplier,
}: KeyInsightsProps) {
  // Lowest price entry point (exclude ₹0)
  const priced = products.filter((p) => p.price > 0);
  const cheapest = priced.reduce((a, b) => (a.price < b.price ? a : b), priced[0]);

  // Most reviewed
  const mostReviewed = products.reduce((a, b) => (a.reviews > b.reviews ? a : b), products[0]);

  const fmtRev = (n: number) => formatCurrency(n, currencySymbol, currency);

  const insights: InsightCardProps[] = [
    {
      icon: "🏆",
      label: "Revenue Leader",
      title: topProductTitle,
      value: `${fmtRev(topProductRevenue)}/mo`,
      detail: "Highest estimated monthly revenue among top-10 products using rank × review hybrid model.",
      accentClass: "text-amber-400",
    },
    {
      icon: "💡",
      label: "Lowest Entry Point",
      title: cheapest?.title ?? "—",
      value: cheapest ? `${currencySymbol}${cheapest.price.toLocaleString("en-IN")}` : "—",
      detail: `This price point enables market entry with lowest inventory capital risk for new sellers.`,
      accentClass: "text-green-400",
    },
    {
      icon: "📊",
      label: "Most Reviewed",
      title: mostReviewed?.title ?? "—",
      value: mostReviewed
        ? mostReviewed.reviews >= 100_000
          ? `${(mostReviewed.reviews / 100_000).toFixed(1)}L reviews`
          : mostReviewed.reviews >= 1_000
          ? `${(mostReviewed.reviews / 1_000).toFixed(1)}K reviews`
          : `${mostReviewed.reviews} reviews`
        : "—",
      detail: `Social proof leader. Zipf β = ${algebraicBeta} across ${algebraicMaxRank} estimated BSR slots (${algebraicMultiplier}× top-10 multiplier).`,
      accentClass: "text-blue-400",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      {insights.map((ins) => (
        <InsightCard key={ins.label} {...ins} />
      ))}
    </div>
  );
}

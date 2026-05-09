"use client";

interface RegionInfo {
  region: string;
  currency: string;
  symbol: string;
  flag: string;
  onlinePct: number;
  amazonOfOnline: number;
}

interface RegionBannerProps {
  region: RegionInfo;
  amazonSharePct: number;
  category: string;
  detectionSource: string;
  channelNotes: string;
  scrapedVia: string;
}

export default function RegionBanner({
  region,
  amazonSharePct,
  category,
  detectionSource,
  channelNotes,
  scrapedVia,
}: RegionBannerProps) {
  const onlinePct = Math.round(region.onlinePct * 100);
  const isDemo = scrapedVia === "demo";

  return (
    <div className="border border-border/30 bg-white/[0.015] rounded-lg px-5 py-3 flex flex-wrap items-center gap-x-6 gap-y-2">
      {/* Region pill */}
      <div className="flex items-center gap-2">
        <span className="text-xl">{region.flag}</span>
        <div className="flex flex-col">
          <span className="text-[10px] font-mono text-foreground/30 uppercase tracking-widest">Market</span>
          <span className="text-sm font-light text-foreground/80 capitalize">{region.region}</span>
        </div>
      </div>

      <div className="w-px h-8 bg-border/30 hidden sm:block" />

      {/* Currency */}
      <div className="flex flex-col">
        <span className="text-[10px] font-mono text-foreground/30 uppercase tracking-widest">Currency</span>
        <span className="text-sm font-light text-foreground/80">{region.symbol} {region.currency}</span>
      </div>

      <div className="w-px h-8 bg-border/30 hidden sm:block" />

      {/* Online penetration */}
      <div className="flex flex-col">
        <span className="text-[10px] font-mono text-foreground/30 uppercase tracking-widest">E-Commerce Share</span>
        <span className="text-sm font-light text-foreground/80">{onlinePct}% of retail</span>
      </div>

      <div className="w-px h-8 bg-border/30 hidden sm:block" />

      {/* Amazon share */}
      <div className="flex flex-col">
        <span className="text-[10px] font-mono text-foreground/30 uppercase tracking-widest">Amazon Share</span>
        <span className="text-sm font-light" style={{ color: "var(--accent-gold)" }}>~{amazonSharePct}%</span>
      </div>

      <div className="w-px h-8 bg-border/30 hidden sm:block" />

      {/* Category */}
      <div className="flex flex-col">
        <span className="text-[10px] font-mono text-foreground/30 uppercase tracking-widest">Category</span>
        <span className="text-sm font-light text-foreground/80 capitalize">
          {category}
          <span className="text-[9px] font-mono text-foreground/25 ml-1.5">via {detectionSource}</span>
        </span>
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Channel notes + scrape badge */}
      <div className="flex items-center gap-3">
        <p className="text-[10px] font-mono text-foreground/25 leading-snug max-w-xs hidden lg:block">{channelNotes}</p>
        <span className={`text-[8px] font-mono border px-2 py-0.5 rounded-sm uppercase tracking-widest whitespace-nowrap ${
          isDemo
            ? "border-green-400/20 bg-green-500/5 text-green-400/60"
            : "border-border/30 bg-white/5 text-foreground/30"
        }`}>
          {isDemo ? "⬡ Demo" : `⬡ ${scrapedVia}`}
        </span>
      </div>
    </div>
  );
}

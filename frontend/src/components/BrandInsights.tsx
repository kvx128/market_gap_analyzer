"use client";

interface BrandInsightsProps {
  revenueOpportunity: string;
  competitorKillStrategy: string;
  luxuryTagline: string;
  luxuryRenderUrl: string;
}

export default function BrandInsights({
  revenueOpportunity,
  competitorKillStrategy,
  luxuryTagline,
  luxuryRenderUrl,
}: BrandInsightsProps) {
  return (
    <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-8">
      {/* Left Column: Data Cards */}
      <div className="flex flex-col gap-6">
        {/* Opportunity Card */}
        <div className="border border-border/50 p-6 rounded-sm flex flex-col gap-3 bg-foreground/[0.02] hover:border-border/80 transition-colors">
          <p className="text-[10px] font-mono text-foreground/40 uppercase tracking-[0.2em]">
            Growth Metric
          </p>
          <div className="flex items-center gap-3">
            <span className="text-green-400 text-2xl">↑</span>
            <p className="text-2xl font-light text-foreground tracking-wide">
              {revenueOpportunity}
            </p>
          </div>
          <p className="text-xs text-foreground/40 font-mono leading-relaxed">
            Estimated uplift from closing the identified aesthetic gap in this market segment.
          </p>
        </div>

        {/* Tactical Advice */}
        <div className="border border-border/50 p-6 rounded-sm flex flex-col gap-4 bg-foreground/[0.02] hover:border-border/80 transition-colors">
          <p className="text-[10px] font-mono text-foreground/40 uppercase tracking-[0.2em]">
            Tactical Brief
          </p>
          <blockquote className="border-l-2 border-green-400/60 pl-4">
            <p className="text-sm text-foreground/80 font-light leading-relaxed italic">
              &ldquo;{competitorKillStrategy}&rdquo;
            </p>
          </blockquote>
          <p className="text-[10px] font-mono text-foreground/30 uppercase tracking-[0.15em]">
            — Aura Intelligence Engine
          </p>
        </div>
      </div>

      {/* Right Column: Instagram Preview */}
      <div className="flex flex-col gap-4">
        <p className="text-[10px] font-mono text-foreground/40 uppercase tracking-[0.2em]">
          Social Preview
        </p>

        <div className="border border-border/50 rounded-sm overflow-hidden bg-foreground/[0.02] hover:border-border/80 transition-colors max-w-sm mx-auto w-full">
          {/* Instagram-style header */}
          <div className="flex items-center justify-between px-3 py-2.5 border-b border-border/30">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-600 flex items-center justify-center">
                <span className="text-[8px] font-bold text-white">A</span>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-foreground/90">aura.brand</p>
                <p className="text-[9px] text-foreground/40 font-mono">Sponsored</p>
              </div>
            </div>
            <span className="text-foreground/40 text-lg">···</span>
          </div>

          {/* Image */}
          <div className="relative aspect-square w-full overflow-hidden bg-foreground/5">
            <img
              src={luxuryRenderUrl}
              alt="Luxury render preview"
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  "https://loremflickr.com/800/800/luxury,minimal,fashion";
              }}
            />
          </div>

          {/* Instagram-style footer */}
          <div className="px-3 py-3 flex flex-col gap-1.5">
            <div className="flex items-center gap-3 text-foreground/50">
              <span className="text-base hover:text-red-400 cursor-pointer transition-colors">♡</span>
              <span className="text-base hover:text-foreground/80 cursor-pointer transition-colors">○</span>
              <span className="text-base hover:text-foreground/80 cursor-pointer transition-colors">⬡</span>
            </div>
            <p className="text-[10px] font-mono text-foreground/40">1,204 likes</p>
            <p className="text-xs text-foreground/80 leading-relaxed">
              <span className="font-semibold">aura.brand</span>{" "}
              <span className="text-foreground/60 italic">{luxuryTagline}</span>
            </p>
            <p className="text-[9px] font-mono text-foreground/30 uppercase tracking-widest mt-1">
              View all 48 comments
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

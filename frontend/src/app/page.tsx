"use client";

import { useState } from "react";
import SearchHero from "@/components/SearchHero";
import MarketTable, { MarketProduct } from "@/components/MarketTable";
import LuxeUpgrade from "@/components/LuxeUpgrade";
import LoadingTerminal from "@/components/LoadingTerminal";
import BrandInsights from "@/components/BrandInsights";

type AppState = "IDLE" | "LOADING" | "RESULTS" | "ERROR";

interface BrandKitData {
  revenueOpportunity: string;
  competitorKillStrategy: string;
  luxuryTagline: string;
}

export default function Home() {
  const [appState, setAppState] = useState<AppState>("IDLE");
  const [statusMessage, setStatusMessage] = useState("");
  const [marketData, setMarketData] = useState<MarketProduct[]>([]);
  const [targetProduct, setTargetProduct] = useState<any>(null);
  const [luxuryRenderUrl, setLuxuryRenderUrl] = useState<string>("");
  const [brandKit, setBrandKit] = useState<BrandKitData | null>(null);
  const [demoMode, setDemoMode] = useState<boolean>(false);

  const handleSearch = async (url: string) => {
    setAppState("LOADING");

    const messages = [
      "Establishing secure connection to Firecrawl...",
      "Extracting market metadata and competitor imagery...",
      "Gemini: Identifying high-revenue aesthetic gaps...",
      "Aura Engine: Crafting luxury brand intelligence...",
    ];

    let msgIndex = 0;
    setStatusMessage(messages[msgIndex]);
    const interval = setInterval(() => {
      msgIndex = (msgIndex + 1) % messages.length;
      setStatusMessage(messages[msgIndex]);
    }, 2500);

    try {
      const response = await fetch("http://localhost:5000/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, demo: demoMode }),
      });

      clearInterval(interval);

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error((errData as any).error || "Backend responded with an error");
      }

      const data = await response.json();

      setMarketData(data.topCompetitors || []);
      setTargetProduct(data.targetProduct || null);
      setLuxuryRenderUrl(data.luxuryRenderUrl || "");
      setBrandKit({
        revenueOpportunity: data.revenueOpportunity || "Data unavailable",
        competitorKillStrategy: data.competitorKillStrategy || "Data unavailable",
        luxuryTagline: data.luxuryTagline || "Luxury. Redefined.",
      });

      setAppState("RESULTS");
    } catch (err: any) {
      console.error(err);
      clearInterval(interval);
      setStatusMessage(`System Error: ${err.message || "Failed to process analysis."}`);
      setAppState("ERROR");
    }
  };

  return (
    <main className="min-h-screen bg-background text-foreground flex flex-col items-center pt-20 pb-24 px-4 sm:px-8">
      {/* Navigation / Header */}
      <nav className="absolute top-0 left-0 right-0 p-6 flex justify-between items-center border-b border-border/30">
        <div className="font-light tracking-[0.2em] text-xl">
          AURA<span className="font-medium text-foreground/50">.ai</span>
        </div>
        <div className="flex items-center gap-4">
          {/* Demo Mode Toggle */}
          <label className="flex items-center gap-2 cursor-pointer group">
            <span className="text-[10px] font-mono text-foreground/40 uppercase tracking-widest group-hover:text-foreground/60 transition-colors">
              Demo Mode
            </span>
            <button
              role="switch"
              aria-checked={demoMode}
              onClick={() => setDemoMode((v) => !v)}
              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                demoMode ? "bg-green-500/70" : "bg-foreground/20"
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                  demoMode ? "translate-x-4" : "translate-x-1"
                }`}
              />
            </button>
          </label>
          <div className="text-xs font-mono text-foreground/50 uppercase tracking-widest">
            Market Intelligence
          </div>
        </div>
      </nav>

      {appState === "IDLE" && (
        <div className="w-full max-w-5xl mx-auto flex-1 flex flex-col justify-center">
          {demoMode && (
            <p className="text-center text-[10px] font-mono text-green-400/70 uppercase tracking-widest mb-6 animate-pulse">
              ● Demo Mode Active — Cached Data Will Be Used
            </p>
          )}
          <SearchHero onSearch={handleSearch} />
        </div>
      )}

      {appState === "LOADING" && (
        <div className="w-full max-w-5xl mx-auto flex-1 flex flex-col justify-center">
          <LoadingTerminal statusMessage={statusMessage} />
        </div>
      )}

      {appState === "ERROR" && (
        <div className="w-full max-w-5xl mx-auto flex-1 flex flex-col items-center justify-center space-y-6">
          <LoadingTerminal statusMessage={statusMessage} />
          <button
            onClick={() => setAppState("IDLE")}
            className="text-xs font-mono text-red-500/80 hover:text-red-500 uppercase tracking-widest border border-red-500/30 hover:border-red-500 px-6 py-2 rounded transition-colors"
          >
            Reset System
          </button>
        </div>
      )}

      {appState === "RESULTS" && (
        <div className="w-full max-w-6xl mx-auto space-y-24 mt-12 animate-in fade-in slide-in-from-bottom-10 duration-1000 flex-1">
          {/* Market Top Performers */}
          <section className="space-y-8">
            <div className="border-b border-border/50 pb-4">
              <h2 className="text-xl font-light tracking-widest uppercase text-foreground/80">
                Market Top Performers
              </h2>
            </div>
            <MarketTable data={marketData} />
          </section>

          {/* Identity Transformation */}
          <section className="space-y-8">
            <div className="border-b border-border/50 pb-4">
              <h2 className="text-xl font-light tracking-widest uppercase text-foreground/80">
                Identity Transformation
              </h2>
            </div>
            <LuxeUpgrade
              originalImage={targetProduct?.imageUrl}
              newImage={luxuryRenderUrl}
            />
          </section>

          {/* Aura Brand Kit */}
          {brandKit && (
            <section className="space-y-8 pb-10">
              <div className="border-b border-border/50 pb-4">
                <h2 className="text-xl font-light tracking-widest uppercase text-foreground/80">
                  Aura Brand Kit
                </h2>
                <p className="text-xs font-mono text-foreground/40 mt-1">
                  Intelligence-driven growth strategy & social presence
                </p>
              </div>
              <BrandInsights
                revenueOpportunity={brandKit.revenueOpportunity}
                competitorKillStrategy={brandKit.competitorKillStrategy}
                luxuryTagline={brandKit.luxuryTagline}
                luxuryRenderUrl={luxuryRenderUrl}
              />
            </section>
          )}

          <div className="flex justify-center pb-10">
            <button
              onClick={() => setAppState("IDLE")}
              className="text-xs font-mono text-foreground/60 hover:text-foreground uppercase tracking-widest border-b border-foreground/30 hover:border-foreground pb-1 transition-colors"
            >
              Start New Analysis
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="w-full text-center py-6 border-t border-border/20 mt-auto">
        <p className="text-[10px] font-mono text-foreground/30 uppercase tracking-widest">
          Built with Antigravity
        </p>
      </footer>
    </main>
  );
}

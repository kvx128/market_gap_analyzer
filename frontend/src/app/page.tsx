"use client";

import { useState } from "react";
import Link from "next/link";
import SearchHero from "@/components/SearchHero";
import MarketTable, { MarketProduct } from "@/components/MarketTable";
import LuxeUpgrade from "@/components/LuxeUpgrade";
import LoadingTerminal from "@/components/LoadingTerminal";
import BrandInsights from "@/components/BrandInsights";

type AppState = "IDLE" | "LOADING" | "RESULTS" | "ERROR";

interface BrandKitData {
  revenueOpportunity: string;
  revenueOpportunityReason?: string;
  competitorKillStrategy: string;
  luxuryTagline: string;
  instagramCaption?: string;
  brandingGaps: string[];
  transformationReasoning?: string;
}

const LOADING_MESSAGES = [
  "Establishing secure connection to Firecrawl...",
  "Extracting market metadata and competitor imagery...",
  "Searching top 5 competitor products...",
  "Gemini: Identifying high-revenue aesthetic gaps...",
  "Scoring aesthetic quality across product set...",
  "Aura Engine: Generating luxury brand identity...",
  "Rendering AI product photography...",
  "Compiling brand intelligence report...",
];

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

    let msgIndex = 0;
    setStatusMessage(LOADING_MESSAGES[msgIndex]);
    const interval = setInterval(() => {
      msgIndex = (msgIndex + 1) % LOADING_MESSAGES.length;
      setStatusMessage(LOADING_MESSAGES[msgIndex]);
    }, 2200);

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
        revenueOpportunity: data.revenueOpportunity || "Est. +25% Revenue Lift",
        revenueOpportunityReason: data.revenueOpportunityReason || "",
        competitorKillStrategy: data.competitorKillStrategy || "Data unavailable",
        luxuryTagline: data.luxuryTagline || "Luxury. Redefined.",
        instagramCaption: data.instagramCaption || "",
        brandingGaps: Array.isArray(data.brandingGaps) ? data.brandingGaps : [],
        transformationReasoning: data.transformationReasoning || "",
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
    <main className="min-h-screen bg-background text-foreground flex flex-col items-center pb-24 px-4 sm:px-8 noise">

      {/* ── Navigation ── */}
      <nav className="w-full max-w-7xl mx-auto py-5 flex justify-between items-center border-b border-border/20">
        <div className="font-extralight tracking-[0.3em] text-xl flex items-baseline gap-0.5">
          AURA
          <span className="font-light text-foreground/40 text-base">.ai</span>
        </div>

        <div className="flex items-center gap-5">
          {/* Demo Toggle */}
          <label className="flex items-center gap-2.5 cursor-pointer group">
            <span className="text-[9px] font-mono text-foreground/35 uppercase tracking-[0.15em] group-hover:text-foreground/55 transition-colors">
              Demo
            </span>
            <button
              role="switch"
              aria-checked={demoMode}
              onClick={() => setDemoMode((v) => !v)}
              className={`relative inline-flex h-4.5 w-8 h-[18px] w-[32px] items-center rounded-full transition-colors ${
                demoMode ? "bg-green-500/60" : "bg-white/10"
              }`}
            >
              <span
                className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform ${
                  demoMode ? "translate-x-[17px]" : "translate-x-[3px]"
                }`}
              />
            </button>
          </label>

          <div className="text-[9px] font-mono text-foreground/30 uppercase tracking-[0.2em]">
            Brand Studio
          </div>

          <Link
            href="/market"
            className="text-[9px] font-mono text-foreground/40 hover:text-foreground/70 uppercase tracking-[0.2em] border border-border/25 hover:border-border/50 px-3 py-1.5 rounded-full transition-all"
          >
            Market Intel →
          </Link>
        </div>
      </nav>

      {/* ── IDLE State ── */}
      {appState === "IDLE" && (
        <div className="w-full max-w-5xl mx-auto flex-1 flex flex-col justify-center bg-hero-gradient pt-8">
          {demoMode && (
            <div className="flex justify-center mb-4">
              <div className="inline-flex items-center gap-2 border border-green-500/20 bg-green-500/5 px-3 py-1.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                <span className="text-[9px] font-mono text-green-400/80 uppercase tracking-[0.15em]">
                  Demo Mode — Cached Data
                </span>
              </div>
            </div>
          )}
          <SearchHero onSearch={handleSearch} />
        </div>
      )}

      {/* ── Loading State ── */}
      {appState === "LOADING" && (
        <div className="w-full max-w-5xl mx-auto flex-1 flex flex-col justify-center pt-16">
          <LoadingTerminal statusMessage={statusMessage} />
        </div>
      )}

      {/* ── Error State ── */}
      {appState === "ERROR" && (
        <div className="w-full max-w-5xl mx-auto flex-1 flex flex-col items-center justify-center space-y-8 pt-16">
          <LoadingTerminal statusMessage={statusMessage} />
          <button
            onClick={() => setAppState("IDLE")}
            className="text-[10px] font-mono text-red-400/70 hover:text-red-400 uppercase tracking-[0.2em] border border-red-400/20 hover:border-red-400/50 px-6 py-2.5 rounded-full transition-all"
          >
            Reset System
          </button>
        </div>
      )}

      {/* ── Results State ── */}
      {appState === "RESULTS" && (
        <div className="w-full max-w-6xl mx-auto space-y-20 mt-14 animate-fade-in flex-1">

          {/* Section: Market Top Performers */}
          <section className="space-y-6">
            <div className="border-b border-border/30 pb-4 flex items-end justify-between">
              <div>
                <h2 className="text-sm font-mono text-foreground/40 uppercase tracking-[0.2em] mb-1">
                  01 — Competitive Landscape
                </h2>
                <p className="text-2xl font-light tracking-wide text-foreground">
                  Market Top Performers
                </p>
              </div>
              <span className="text-[10px] font-mono text-foreground/25 uppercase tracking-widest">
                {marketData.length} products analyzed
              </span>
            </div>
            <MarketTable data={marketData} targetTitle={targetProduct?.title} />
          </section>

          {/* Section: Identity Transformation */}
          <section className="space-y-6">
            <div className="border-b border-border/30 pb-4">
              <h2 className="text-sm font-mono text-foreground/40 uppercase tracking-[0.2em] mb-1">
                02 — Visual Transformation
              </h2>
              <p className="text-2xl font-light tracking-wide text-foreground">
                Identity Transformation
              </p>
            </div>
            <LuxeUpgrade
              originalImage={targetProduct?.imageUrl}
              newImage={luxuryRenderUrl}
              productTitle={targetProduct?.title}
            />
          </section>

          {/* Section: Aura Brand Kit */}
          {brandKit && (
            <section className="space-y-6 pb-10">
              <div className="border-b border-border/30 pb-4">
                <h2 className="text-sm font-mono text-foreground/40 uppercase tracking-[0.2em] mb-1">
                  03 — Intelligence Output
                </h2>
                <p className="text-2xl font-light tracking-wide text-foreground">
                  Aura Brand Kit
                </p>
              </div>
              <BrandInsights
                productTitle={targetProduct?.title}
                revenueOpportunity={brandKit.revenueOpportunity}
                revenueOpportunityReason={brandKit.revenueOpportunityReason}
                competitorKillStrategy={brandKit.competitorKillStrategy}
                luxuryTagline={brandKit.luxuryTagline}
                instagramCaption={brandKit.instagramCaption}
                luxuryRenderUrl={luxuryRenderUrl}
                brandingGaps={brandKit.brandingGaps}
                transformationReasoning={brandKit.transformationReasoning}
              />
            </section>
          )}

          {/* Reset */}
          <div className="flex justify-center pb-10">
            <button
              onClick={() => setAppState("IDLE")}
              className="text-[10px] font-mono text-foreground/40 hover:text-foreground/70 uppercase tracking-[0.2em] border-b border-foreground/20 hover:border-foreground/50 pb-1 transition-all"
            >
              ← Start New Analysis
            </button>
          </div>
        </div>
      )}

      {/* ── Footer ── */}
      <footer className="w-full text-center py-5 border-t border-border/15 mt-auto">
        <p className="text-[9px] font-mono text-foreground/20 uppercase tracking-[0.25em]">
          Aura — Built with Antigravity · Market Intelligence Platform
        </p>
      </footer>
    </main>
  );
}

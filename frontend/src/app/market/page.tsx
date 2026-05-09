"use client";

import { useState } from "react";
import Link from "next/link";
import KpiCard, { formatCurrency } from "@/components/market/KpiCard";
import RegionBanner from "@/components/market/RegionBanner";
import ProductsTable from "@/components/market/ProductsTable";
import RevenueChart from "@/components/market/RevenueChart";
import RevenueDonut from "@/components/market/RevenueDonut";
import KeyInsights from "@/components/market/KeyInsights";
import GuardrailCard from "@/components/market/GuardrailCard";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface MarketSummary {
  region: { region: string; currency: string; symbol: string; flag: string; onlinePct: number; amazonOfOnline: number };
  category: string;
  detectionSource: string;
  channelNotes: string;
  amazonSharePct: number;
  scaleFactor: number;
  products: any[];
  top10MonthlyRevenue: number;
  top10AnnualRevenue: number;
  avgProductRevenueMonthly: number;
  hasVelocityData: boolean;
  velocityProductCount: number;
  categoryReviewMultiplier: { low:number; mid:number; high:number; label:string };
  categoryBsrAnchor: { rank1:number; decay:number };
  demographic: {
    demographicTamAnnualLow: number; demographicTamAnnualMid: number;
    demographicTamAnnualHigh: number; demographicTamMonthlyMid: number;
    zipfVsDemographicRatio: number;
    guardrailStatus: "within_bounds"|"conservative"|"exceeds_ceiling";
    guardrailNote: string;
  };
  topProductRevenue: number;
  topProductTitle: string;
  totalProductsAnalyzed: number;
  algebraicTamMonthly: number;
  algebraicTamAnnual: number;
  algebraicTotalMarketMonthly: number;
  algebraicTotalMarketAnnual: number;
  algebraicMultiplier: number;
  algebraicBeta: number;
  algebraicK: number;
  algebraicMaxRank: number;
  estimatedAmazonMonthly: number;
  estimatedAmazonAnnual: number;
  totalMarketMonthly: number;
  totalMarketAnnual: number;
  totalMarketMonthlyLow: number;
  totalMarketMonthlyHigh: number;
  currencySymbol: string;
  currency: string;
  scrapedVia: string;
}

type PageState = "IDLE" | "LOADING" | "RESULTS" | "ERROR";

const LOADING_MESSAGES = [
  "Establishing Firecrawl connection...",
  "Scraping Amazon Best Sellers page...",
  "Gemini: Parsing product metadata...",
  "Running rank-review hybrid model...",
  "Fitting Zipf power-law curve...",
  "Computing channel-mix TAM scaling...",
  "Assembling market intelligence report...",
];

// ---------------------------------------------------------------------------
// TAM Methodology Card
// ---------------------------------------------------------------------------

function MethodologyCard() {
  return (
    <div className="border border-border/20 bg-white/[0.01] rounded-lg px-5 py-4">
      <p className="text-[9px] font-mono text-foreground/25 uppercase tracking-[0.2em] mb-3">Revenue Estimation Engine — 4 Signal Model</p>
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        {[
          { step: "01", title: "Category BSR Curve", desc: "Rank-1 anchor differs by category (electronics: 2K/day vs books: 800/day). Decay exponent fitted per vertical." },
          { step: "02", title: "Category Review Mult.", desc: "Electronics: 30–55× (high review friction). Fashion: 60–85×. Consumables: 100–150× (low friction, repeat)." },
          { step: "03", title: "Zipf OLS Extrapolation", desc: "Log-log OLS gives β. Integrate S(r)=C·(r+0.5)^−β to rank max_rank. No AI in the math." },
          { step: "04", title: "Demographic Guardrail", desc: "Bottom-up macro TAM (category share of total e-commerce) as a physical ceiling cross-check." },
        ].map(({ step, title, desc }) => (
          <div key={step} className="flex gap-3">
            <span className="text-[10px] font-mono text-foreground/15 mt-0.5 flex-shrink-0">{step}</span>
            <div>
              <p className="text-[10px] font-mono text-foreground/40 mb-1">{title}</p>
              <p className="text-[10px] text-foreground/25 leading-relaxed">{desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Section Header
// ---------------------------------------------------------------------------

function SectionHeader({ num, sub, title, right }: { num: string; sub: string; title: string; right?: string }) {
  return (
    <div className="border-b border-border/30 pb-4 flex items-end justify-between">
      <div>
        <h2 className="text-sm font-mono text-foreground/40 uppercase tracking-[0.2em] mb-1">{num} — {sub}</h2>
        <p className="text-2xl font-light tracking-wide text-foreground">{title}</p>
      </div>
      {right && <span className="text-[10px] font-mono text-foreground/25 uppercase tracking-widest">{right}</span>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Page
// ---------------------------------------------------------------------------

export default function MarketPage() {
  const [pageState, setPageState] = useState<PageState>("IDLE");
  const [url, setUrl] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [data, setData] = useState<MarketSummary | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleAnalyze = async () => {
    if (!demoMode && !url.trim()) return;
    setPageState("LOADING");
    setErrorMsg("");

    let msgIdx = 0;
    setStatusMsg(LOADING_MESSAGES[0]);
    const interval = setInterval(() => {
      msgIdx = (msgIdx + 1) % LOADING_MESSAGES.length;
      setStatusMsg(LOADING_MESSAGES[msgIdx]);
    }, 1800);

    try {
      const res = await fetch("http://localhost:5000/api/market", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim(), demo: demoMode }),
      });
      clearInterval(interval);
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error((e as any).error || "Backend error");
      }
      setData(await res.json());
      setPageState("RESULTS");
    } catch (err: any) {
      clearInterval(interval);
      setErrorMsg(err.message || "Analysis failed.");
      setPageState("ERROR");
    }
  };

  const sym = data?.currencySymbol ?? "₹";
  const cur = data?.currency ?? "INR";
  const fmt = (n: number) => formatCurrency(n, sym, cur);

  return (
    <main className="min-h-screen bg-background text-foreground flex flex-col items-center pb-24 px-4 sm:px-8 noise">

      {/* ── Nav ── */}
      <nav className="w-full max-w-7xl mx-auto py-5 flex justify-between items-center border-b border-border/20">
        <Link href="/" className="font-extralight tracking-[0.3em] text-xl flex items-baseline gap-0.5 hover:opacity-70 transition-opacity">
          AURA<span className="font-light text-foreground/40 text-base">.ai</span>
        </Link>
        <div className="flex items-center gap-5">
          {/* Demo toggle */}
          <label className="flex items-center gap-2.5 cursor-pointer group">
            <span className="text-[9px] font-mono text-foreground/35 uppercase tracking-[0.15em] group-hover:text-foreground/55 transition-colors">
              Demo
            </span>
            <button
              role="switch"
              aria-checked={demoMode}
              onClick={() => setDemoMode((v) => !v)}
              className={`relative inline-flex items-center rounded-full transition-colors h-[18px] w-[32px] ${demoMode ? "bg-green-500/60" : "bg-white/10"}`}
            >
              <span className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform ${demoMode ? "translate-x-[17px]" : "translate-x-[3px]"}`} />
            </button>
          </label>
          <div className="text-[9px] font-mono text-foreground/30 uppercase tracking-[0.2em]">Category Intelligence</div>
          <Link href="/" className="text-[9px] font-mono text-foreground/30 hover:text-foreground/60 uppercase tracking-[0.2em] transition-colors border-b border-foreground/15 hover:border-foreground/40 pb-0.5">
            ← Brand Studio
          </Link>
        </div>
      </nav>

      {/* ── IDLE ── */}
      {pageState === "IDLE" && (
        <div className="w-full max-w-3xl mx-auto flex-1 flex flex-col justify-center bg-hero-gradient pt-10">
          {/* Hero */}
          <div className="text-center space-y-4 mb-10 animate-fade-in-up">
            <p className="text-[9px] font-mono text-foreground/30 uppercase tracking-[0.3em]">Market Size Estimator</p>
            <h1 className="text-4xl sm:text-5xl font-extralight tracking-wide leading-tight">
              Category <span className="text-gold">TAM</span>
            </h1>
            <p className="text-foreground/45 font-light max-w-lg mx-auto leading-relaxed text-sm">
              Paste an Amazon Best Sellers URL to reverse-engineer the Total Addressable Market.
              Revenue figures are <span className="text-foreground/65">algorithmically computed</span> — rank model, review signals, and Zipf power-law extrapolation.
            </p>
          </div>

          {/* URL Input */}
          <div className="space-y-3">
            {demoMode ? (
              <div className="flex justify-center mb-2">
                <div className="inline-flex items-center gap-2 border border-green-500/20 bg-green-500/5 px-3 py-1.5 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                  <span className="text-[9px] font-mono text-green-400/80 uppercase tracking-[0.15em]">Demo — Shoes/India Cached Data</span>
                </div>
              </div>
            ) : null}

            <div className={`flex rounded-lg border bg-white/[0.03] glow-focus overflow-hidden ${
              demoMode ? "border-green-500/20 opacity-50 pointer-events-none" : "border-border/40"
            }`}>
              <div className="flex-1 flex items-center px-4 gap-3">
                <span className="text-foreground/20 text-sm font-mono">↗</span>
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAnalyze()}
                  placeholder="https://www.amazon.in/gp/bestsellers/shoes"
                  className="flex-1 bg-transparent text-sm font-light text-foreground/80 placeholder-foreground/20 outline-none py-4"
                  disabled={demoMode}
                />
              </div>
              <button
                onClick={handleAnalyze}
                className="px-6 py-4 text-[10px] font-mono uppercase tracking-[0.2em] text-foreground/60 hover:text-foreground border-l border-border/30 hover:bg-white/[0.04] transition-all"
              >
                Analyze →
              </button>
            </div>

            {!demoMode && (
              <button
                onClick={handleAnalyze}
                className="w-full py-3 text-[10px] font-mono uppercase tracking-[0.2em] text-foreground/50 hover:text-foreground border border-border/30 hover:border-border/60 rounded-lg hover:bg-white/[0.02] transition-all"
              >
                {demoMode ? "Load Demo Data" : "Analyze Market →"}
              </button>
            )}
            {demoMode && (
              <button
                onClick={handleAnalyze}
                className="w-full py-3 text-[10px] font-mono uppercase tracking-[0.2em] text-green-400/70 hover:text-green-400 border border-green-500/20 hover:border-green-500/40 rounded-lg hover:bg-green-500/[0.03] transition-all"
              >
                Load Demo — Shoes India →
              </button>
            )}
          </div>

          {/* Examples */}
          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {[
              "amazon.in/gp/bestsellers/shoes",
              "amazon.in/gp/bestsellers/electronics",
              "amazon.in/gp/bestsellers/beauty",
              "amazon.com/gp/bestsellers/books",
            ].map((ex) => (
              <button
                key={ex}
                onClick={() => setUrl(`https://www.${ex}`)}
                className="text-[9px] font-mono text-foreground/25 hover:text-foreground/50 border border-border/20 hover:border-border/40 px-3 py-1.5 rounded-full transition-all"
              >
                {ex}
              </button>
            ))}
          </div>

          {/* Methodology preview */}
          <div className="mt-10">
            <MethodologyCard />
          </div>
        </div>
      )}

      {/* ── LOADING ── */}
      {pageState === "LOADING" && (
        <div className="flex-1 flex flex-col items-center justify-center gap-8">
          <div className="text-center space-y-3">
            <div className="flex justify-center mb-4">
              <div className="relative w-12 h-12">
                <span className="absolute inset-0 rounded-full border border-amber-400/20 animate-ping" />
                <span className="absolute inset-2 rounded-full border border-amber-400/40" />
              </div>
            </div>
            <p className="text-[9px] font-mono text-foreground/25 uppercase tracking-[0.3em]">Market Engine</p>
            <p className="text-foreground/60 font-light text-sm max-w-xs mx-auto leading-relaxed">{statusMsg}</p>
          </div>
          <div className="w-64 h-px bg-border/20 overflow-hidden rounded-full">
            <div className="h-full animate-shimmer" />
          </div>
        </div>
      )}

      {/* ── ERROR ── */}
      {pageState === "ERROR" && (
        <div className="flex-1 flex flex-col items-center justify-center gap-6">
          <p className="text-[9px] font-mono text-red-400/60 uppercase tracking-widest">System Error</p>
          <p className="text-foreground/50 font-light text-sm max-w-sm text-center">{errorMsg}</p>
          <button
            onClick={() => setPageState("IDLE")}
            className="text-[10px] font-mono text-red-400/70 hover:text-red-400 uppercase tracking-[0.2em] border border-red-400/20 hover:border-red-400/50 px-6 py-2.5 rounded-full transition-all"
          >
            Reset
          </button>
        </div>
      )}

      {/* ── RESULTS ── */}
      {pageState === "RESULTS" && data && (
        <div className="w-full max-w-6xl mx-auto space-y-20 mt-14 animate-fade-in flex-1">

          {/* 01 — Region Overview */}
          <section className="space-y-6">
            <SectionHeader num="01" sub="Market Context" title="Region & Channel Overview" right={`${data.totalProductsAnalyzed} products analyzed`} />
            <RegionBanner
              region={data.region}
              amazonSharePct={data.amazonSharePct}
              category={data.category}
              detectionSource={data.detectionSource}
              channelNotes={data.channelNotes}
              scrapedVia={data.scrapedVia}
            />
          </section>

          {/* 02 — TAM Layers */}
          <section className="space-y-6">
            <SectionHeader num="02" sub="Revenue Estimation" title="Total Addressable Market" />
            {/* Layer 1 */}
            <div>
              <p className="text-[9px] font-mono text-foreground/25 uppercase tracking-[0.2em] mb-3">Layer 1 — Directly Observed (Top-{data.totalProductsAnalyzed})</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <KpiCard label="Top-10 Monthly Revenue" value={fmt(data.top10MonthlyRevenue)} sub="Direct hybrid model output" badge="Observed" badgeColor="muted" />
                <KpiCard label="Top-10 Annual Revenue" value={fmt(data.top10AnnualRevenue)} sub="× 12 months" badge="Observed" badgeColor="muted" />
                <KpiCard label="Avg Product / Month" value={fmt(data.avgProductRevenueMonthly)} sub="Revenue leader excluded from avg if outlier" badge="Mean" badgeColor="muted" />
                <KpiCard label="Revenue Leader" value={fmt(data.topProductRevenue) + "/mo"} sub={data.topProductTitle.slice(0, 40)} badge="Top Product" badgeColor="gold" />
              </div>
            </div>

            {/* Layer 2 */}
            <div>
              <p className="text-[9px] font-mono text-foreground/25 uppercase tracking-[0.2em] mb-3">
                Layer 2 — Algebraic Zipf TAM (β = {data.algebraicBeta}, max rank = {data.algebraicMaxRank})
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <KpiCard label="Amazon Category TAM" value={fmt(data.algebraicTamMonthly) + "/mo"} sub={`${fmt(data.algebraicTamAnnual)}/yr`} badge="Zipf" badgeColor="green" />
                <KpiCard label="Total Market (Zipf)" value={fmt(data.algebraicTotalMarketMonthly) + "/mo"} sub={`${fmt(data.algebraicTotalMarketAnnual)}/yr`} badge="Zipf Scaled" badgeColor="green" />
                <KpiCard label="TAM Multiplier" value={`${data.algebraicMultiplier}×`} sub={`Top-${data.totalProductsAnalyzed} → full category factor`} badge="Zipf" badgeColor="green" hint="OLS log-log fit" />
                <KpiCard label="Est. BSR Slots" value={data.algebraicMaxRank.toLocaleString()} sub={`Sellers until revenue < 0.1% of rank 1`} badge="Model" badgeColor="muted" />
              </div>
            </div>

            {/* Layer 3 */}
            <div>
              <p className="text-[9px] font-mono text-foreground/25 uppercase tracking-[0.2em] mb-3">
                Layer 3 — Channel-Mix Scaled Total Market (Amazon ~{data.amazonSharePct}% of online)
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <KpiCard label="Amazon Category (×{data.scaleFactor})" value={fmt(data.estimatedAmazonMonthly) + "/mo"} sub={`Top-${data.totalProductsAnalyzed} × ${data.scaleFactor} scale factor`} badge="Amazon Est." badgeColor="gold" />
                <KpiCard label="Total Market (Point)" value={fmt(data.totalMarketMonthly) + "/mo"} sub={`${fmt(data.totalMarketAnnual)}/yr`} badge="TAM" badgeColor="gold" />
                <KpiCard label="Conservative Bound" value={fmt(data.totalMarketMonthlyLow) + "/mo"} sub="High Amazon-share scenario" badge="Low TAM" badgeColor="muted" />
                <KpiCard label="Optimistic Bound" value={fmt(data.totalMarketMonthlyHigh) + "/mo"} sub="Low Amazon-share scenario" badge="High TAM" badgeColor="blue" />
              </div>
            </div>

            <MethodologyCard />

            {/* Intelligence Engine: live parameters */}
            {data && (
              <div className="border border-border/20 bg-white/[0.01] rounded-lg px-5 py-4">
                <p className="text-[9px] font-mono text-foreground/25 uppercase tracking-[0.2em] mb-3">Active Model Parameters — {data.category}</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <p className="text-[9px] font-mono text-foreground/30 uppercase tracking-widest mb-1">Review Multiplier</p>
                    <p className="text-sm font-light text-foreground/70">{data.categoryReviewMultiplier.low}–{data.categoryReviewMultiplier.high}× (mid {data.categoryReviewMultiplier.mid}×)</p>
                    <p className="text-[9px] font-mono text-foreground/25 mt-1 leading-relaxed">{data.categoryReviewMultiplier.label}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-mono text-foreground/30 uppercase tracking-widest mb-1">BSR Rank-1 Anchor</p>
                    <p className="text-sm font-light text-foreground/70">{data.categoryBsrAnchor.rank1.toLocaleString()} units/day</p>
                    <p className="text-[9px] font-mono text-foreground/25 mt-1">Decay exponent α = {data.categoryBsrAnchor.decay}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-mono text-foreground/30 uppercase tracking-widest mb-1">Review Velocity Signal</p>
                    <p className={`text-sm font-light ${data.hasVelocityData ? 'text-green-400' : 'text-foreground/40'}`}>
                      {data.hasVelocityData ? `${data.velocityProductCount} products — velocity active` : 'Not available on this page'}
                    </p>
                    <p className="text-[9px] font-mono text-foreground/25 mt-1">
                      {data.hasVelocityData ? '40% velocity + 35% rank + 25% reviews' : 'Fallback: 60% rank + 40% cumulative reviews'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* 03 — Product Breakdown */}
          <section className="space-y-6">
            <SectionHeader num="03" sub="Product Intelligence" title="Competitor Revenue Breakdown" />
            <ProductsTable products={data.products} currencySymbol={sym} currency={cur} />
          </section>

          {/* 04 — Charts */}
          <section className="space-y-6">
            <SectionHeader num="04" sub="Visual Analysis" title="Revenue & Volume Distribution" />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2">
                <RevenueChart products={data.products} currencySymbol={sym} currency={cur} />
              </div>
              <div>
                <RevenueDonut products={data.products} />
              </div>
            </div>
          </section>

          {/* 05 — Demographic Guardrail */}
          <section className="space-y-6">
            <SectionHeader num="05" sub="Bottom-Up Triangulation" title="Demographic Guardrail" />
            <GuardrailCard
              demographic={data.demographic}
              totalMarketAnnual={data.totalMarketAnnual}
              currencySymbol={sym}
              currency={cur}
              category={data.category}
            />
          </section>

          {/* 06 — Key Insights */}
          <section className="space-y-6">
            <SectionHeader num="06" sub="Strategic Signals" title="Key Market Insights" />
            <KeyInsights
              products={data.products}
              topProductTitle={data.topProductTitle}
              topProductRevenue={data.topProductRevenue}
              currencySymbol={sym}
              currency={cur}
              algebraicBeta={data.algebraicBeta}
              algebraicMaxRank={data.algebraicMaxRank}
              algebraicMultiplier={data.algebraicMultiplier}
            />
          </section>

          {/* Reset */}
          <div className="flex justify-center pb-10 gap-6">
            <button
              onClick={() => { setPageState("IDLE"); setData(null); }}
              className="text-[10px] font-mono text-foreground/40 hover:text-foreground/70 uppercase tracking-[0.2em] border-b border-foreground/20 hover:border-foreground/50 pb-1 transition-all"
            >
              ← New Analysis
            </button>
            <Link
              href="/"
              className="text-[10px] font-mono text-foreground/40 hover:text-foreground/70 uppercase tracking-[0.2em] border-b border-foreground/20 hover:border-foreground/50 pb-1 transition-all"
            >
              Brand Studio →
            </Link>
          </div>
        </div>
      )}

      {/* ── Footer ── */}
      <footer className="w-full text-center py-5 border-t border-border/15 mt-auto">
        <p className="text-[9px] font-mono text-foreground/20 uppercase tracking-[0.25em]">
          Aura — Market Intelligence Platform · TAM Engine v1.0
        </p>
      </footer>
    </main>
  );
}

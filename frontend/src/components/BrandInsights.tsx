"use client";

import { useState } from "react";
import {
  TrendingUp,
  Zap,
  Heart,
  MessageCircle,
  Send,
  AlertCircle,
  Lightbulb,
  Download,
  Copy,
  Check,
  ImageOff,
} from "lucide-react";

// Custom Instagram icon — not in lucide-react
function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

interface BrandInsightsProps {
  productTitle?: string;
  revenueOpportunity: string;
  revenueOpportunityReason?: string;
  competitorKillStrategy: string;
  luxuryTagline: string;
  instagramCaption?: string;
  luxuryRenderUrl: string;
  brandingGaps?: string[];
  transformationReasoning?: string;
}

function useClipboard(timeout = 2000) {
  const [copied, setCopied] = useState(false);
  const copy = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), timeout);
    });
  };
  return { copied, copy };
}

function Toast({ show, message }: { show: boolean; message: string }) {
  return (
    <div
      className={`fixed bottom-6 right-6 z-50 flex items-center gap-2.5 bg-foreground text-background px-4 py-3 rounded-xl text-xs font-mono shadow-2xl transition-all duration-300 ${
        show ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2 pointer-events-none"
      }`}
    >
      <Check className="w-3.5 h-3.5" />
      {message}
    </div>
  );
}

export default function BrandInsights({
  productTitle,
  revenueOpportunity,
  revenueOpportunityReason,
  competitorKillStrategy,
  luxuryTagline,
  instagramCaption = "",
  luxuryRenderUrl,
  brandingGaps = [],
  transformationReasoning,
}: BrandInsightsProps) {
  const [imgErr, setImgErr] = useState(false);

  // Only show the image if it's a real generated image (data URL) — never fall back to polo shirt
  const hasRealImage = luxuryRenderUrl?.startsWith("data:") && !imgErr;
  const imgSrc = hasRealImage ? luxuryRenderUrl : null;

  const [toastMsg, setToastMsg] = useState("");
  const [showToast, setShowToast] = useState(false);
  const { copied, copy } = useClipboard();

  const showToastFor = (msg: string) => {
    setToastMsg(msg);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2200);
  };

  const handleInstagramExport = async () => {
    if (!imgSrc) {
      showToastFor("No generated image available yet.");
      return;
    }
    const link = document.createElement("a");
    link.href = imgSrc;
    link.download = `aura_${(productTitle || "render").replace(/\s+/g, "_").slice(0, 30)}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    copy(instagramCaption);
    showToastFor("Image downloaded + caption copied!");
  };

  return (
    <div className="w-full space-y-8 animate-fade-in-up">
      <Toast show={showToast} message={toastMsg} />

      {/* ══ Row 1: Revenue + Tactical Brief ══ */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

        {/* Revenue Opportunity */}
        <div className="border border-border/50 p-6 rounded-lg bg-white/[0.02] hover:border-border/80 transition-all duration-300">
          <p className="text-[9px] font-mono text-foreground/40 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
            <TrendingUp className="w-3 h-3" />
            Revenue Opportunity
          </p>
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-green-500/10 flex items-center justify-center shrink-0">
              <span className="text-green-400 text-base font-medium">↑</span>
            </div>
            <p className="text-3xl font-light text-foreground tracking-wide leading-none">
              {revenueOpportunity}
            </p>
          </div>
          {revenueOpportunityReason && (
            <p className="text-xs text-foreground/50 font-light leading-relaxed border-l border-green-400/30 pl-3">
              {revenueOpportunityReason}
            </p>
          )}
          <div className="mt-4 h-px w-full bg-gradient-to-r from-green-500/20 via-green-500/50 to-transparent rounded-full" />
        </div>

        {/* Tactical Brief */}
        <div className="border border-border/50 p-6 rounded-lg bg-white/[0.02] hover:border-border/80 transition-all duration-300">
          <p className="text-[9px] font-mono text-foreground/40 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
            <Zap className="w-3 h-3" />
            Competitor Kill Strategy
          </p>
          <blockquote className="border-l-2 border-amber-400/50 pl-4">
            <p className="text-sm text-foreground/80 font-light leading-relaxed italic">
              &ldquo;{competitorKillStrategy}&rdquo;
            </p>
          </blockquote>
          <p className="text-[9px] font-mono text-foreground/25 uppercase tracking-[0.15em] mt-4">
            — Aura Intelligence Engine
          </p>
        </div>
      </div>

      {/* ══ Row 2: Branding Gaps ══ */}
      {brandingGaps.length > 0 && (
        <div className="border border-red-500/20 bg-red-500/[0.03] p-6 rounded-lg hover:border-red-500/35 transition-all duration-300">
          <p className="text-[9px] font-mono text-red-400/60 uppercase tracking-[0.2em] mb-5 flex items-center gap-2">
            <AlertCircle className="w-3 h-3" />
            Identified Branding Gaps
          </p>
          <div className="space-y-3">
            {brandingGaps.map((gap, i) => (
              <div key={i} className="flex items-start gap-3 group">
                <span className="text-red-400/50 text-xs mt-0.5 shrink-0 font-mono">{String(i + 1).padStart(2, "0")}</span>
                <p className="text-sm text-foreground/70 font-light leading-relaxed group-hover:text-foreground/90 transition-colors">
                  {gap}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ══ Row 3: Transformation Reasoning ══ */}
      {transformationReasoning && (
        <div className="border border-blue-500/20 bg-blue-500/[0.03] p-6 rounded-lg hover:border-blue-500/35 transition-all duration-300">
          <p className="text-[9px] font-mono text-blue-400/60 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
            <Lightbulb className="w-3 h-3" />
            Why This Transformation Works
          </p>
          <p className="text-sm text-foreground/75 font-light leading-relaxed">
            {transformationReasoning}
          </p>
        </div>
      )}

      {/* ══ Row 4: Social Preview + Instagram Export ══ */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">

        {/* Instagram Preview Card */}
        <div className="space-y-3">
          <p className="text-[9px] font-mono text-foreground/40 uppercase tracking-[0.2em]">
            Social Preview
          </p>

          <div className="border border-border/50 rounded-xl overflow-hidden bg-white/[0.02] hover:border-border/70 transition-all duration-300 max-w-sm">
            {/* Header */}
            <div className="flex items-center justify-between px-3 py-2.5 border-b border-border/20">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-600 flex items-center justify-center shrink-0">
                  <span className="text-[9px] font-bold text-white">A</span>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-foreground/90 leading-tight">aura.brand</p>
                  <p className="text-[9px] text-foreground/35 font-mono leading-tight">Sponsored</p>
                </div>
              </div>
              <span className="text-foreground/30 text-base leading-none">···</span>
            </div>

            {/* Image */}
            <div className="relative aspect-square w-full overflow-hidden bg-white/5">
              {imgSrc ? (
                <>
                  <img
                    src={imgSrc}
                    alt={productTitle ? `Luxury render of ${productTitle}` : "Luxury render for Instagram"}
                    className="w-full h-full object-contain"
                    onError={() => setImgErr(true)}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none" />
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2">
                  <ImageOff className="w-8 h-8 text-foreground/15" />
                  <p className="text-[9px] font-mono text-foreground/20 uppercase tracking-widest text-center px-4">
                    Run analysis to generate image
                  </p>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="px-3 pt-2.5 pb-1 flex items-center gap-3 text-foreground/40">
              <Heart className="w-5 h-5 cursor-pointer hover:text-red-400 transition-colors" />
              <MessageCircle className="w-5 h-5 cursor-pointer hover:text-foreground/70 transition-colors" />
              <Send className="w-5 h-5 cursor-pointer hover:text-foreground/70 transition-colors" />
            </div>

            {/* Footer */}
            <div className="px-3 pb-3 space-y-1">
              <p className="text-[10px] font-mono text-foreground/40">1,204 likes</p>
              <p className="text-xs text-foreground/80 leading-relaxed">
                <span className="font-semibold">aura.brand</span>{" "}
                <span className="text-foreground/55 italic">{luxuryTagline}</span>
              </p>
              <p className="text-[9px] font-mono text-foreground/25 uppercase tracking-widest">
                View all 48 comments
              </p>
            </div>
          </div>
        </div>

        {/* Export Panel */}
        <div className="space-y-4">
          <p className="text-[9px] font-mono text-foreground/40 uppercase tracking-[0.2em]">
            Export for Instagram
          </p>

          {/* Caption Preview */}
          <div className="border border-border/40 rounded-lg bg-white/[0.015] p-4">
            <p className="text-[9px] font-mono text-foreground/30 uppercase tracking-widest mb-2">Caption Preview</p>
            <p className="text-xs text-foreground/60 font-light leading-relaxed whitespace-pre-wrap">
              {instagramCaption}
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex flex-col gap-3">
            <button
              onClick={handleInstagramExport}
              disabled={!imgSrc}
              className={`flex items-center justify-center gap-2.5 w-full px-5 py-3.5 rounded-xl text-xs font-semibold transition-all shadow-lg ${
                imgSrc
                  ? "bg-gradient-to-r from-purple-600 via-red-500 to-amber-500 text-white hover:opacity-90 active:scale-[0.98]"
                  : "bg-white/5 text-foreground/20 border border-border/20 cursor-not-allowed"
              }`}
            >
              <InstagramIcon className="w-4 h-4" />
              {imgSrc ? "Export for Instagram" : "Generate image first"}
              {imgSrc && <Download className="w-3.5 h-3.5 opacity-70" />}
            </button>

            <button
              onClick={() => { copy(instagramCaption); showToastFor("Caption copied to clipboard!"); }}
              className="flex items-center justify-center gap-2.5 w-full px-5 py-3 border border-border/50 text-foreground/60 hover:text-foreground hover:border-border rounded-xl text-xs font-mono uppercase tracking-widest transition-all hover:bg-white/[0.03]"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? "Copied!" : "Copy Caption Only"}
            </button>
          </div>

          <p className="text-[9px] font-mono text-foreground/20 leading-relaxed">
            Downloads the luxury render + copies the caption to clipboard.
            Open Instagram, create a new post, paste the caption.
          </p>
        </div>
      </div>
    </div>
  );
}

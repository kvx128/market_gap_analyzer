"use client";

import { Download } from "lucide-react";
import { useState } from "react";

interface LuxeUpgradeProps {
  originalImage?: string;
  newImage?: string;
  productTitle?: string;
}

/** Proxy CDN images through our backend to bypass hotlink protection */
function proxiedUrl(url?: string): string {
  if (!url) return "";
  // If it's already a data URL or a local path, return as-is
  if (url.startsWith("data:") || url.startsWith("/")) return url;
  return `http://localhost:5000/api/proxy-image?url=${encodeURIComponent(url)}`;
}

/** Placeholder shown when no image is available */
function ImagePlaceholder({ label, title }: { label: string; title?: string }) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-3 bg-white/[0.02] p-6">
      <div className="w-12 h-12 rounded-full border border-border/30 flex items-center justify-center">
        <span className="text-foreground/15 text-xl font-light">✦</span>
      </div>
      <p className="text-[9px] font-mono text-foreground/20 uppercase tracking-widest text-center">
        {label}
      </p>
      {title && (
        <p className="text-[10px] text-foreground/35 font-light text-center max-w-[160px] leading-relaxed">
          {title}
        </p>
      )}
    </div>
  );
}

export default function LuxeUpgrade({ originalImage, newImage, productTitle }: LuxeUpgradeProps) {
  const [originalErr, setOriginalErr] = useState(false);
  const [newErr, setNewErr] = useState(false);

  const originalSrc = proxiedUrl(originalImage);
  const newSrc = newImage?.startsWith("data:") ? newImage : proxiedUrl(newImage);

  const showOriginal = originalSrc && !originalErr;
  const showNew = newSrc && !newErr;

  return (
    <div className="w-full space-y-6 animate-fade-in-up">
      <div className="flex flex-col md:flex-row gap-6 items-stretch justify-center">

        {/* ── Before ── */}
        <div className="flex flex-col items-center gap-3 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-mono text-foreground/40 uppercase tracking-[0.2em] border border-border/50 px-2.5 py-1 rounded-full">
              Before
            </span>
            <span className="text-[9px] font-mono text-foreground/30 uppercase tracking-widest">Current Brand</span>
          </div>

          <div className="w-full aspect-square relative border border-border/50 rounded-lg overflow-hidden bg-white/[0.02] group">
            {/* Degraded overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/10 z-10 pointer-events-none" />
            {showOriginal ? (
              <img
                src={originalSrc}
                alt={productTitle || "Original product"}
                className="w-full h-full object-contain transition-transform duration-700 group-hover:scale-105 grayscale-[20%]"
                onError={() => setOriginalErr(true)}
              />
            ) : (
              <ImagePlaceholder label="No product image available" title={productTitle} />
            )}
            <div className="absolute bottom-3 left-3 z-20">
              <span className="text-[9px] font-mono text-white/30 uppercase tracking-widest bg-black/40 px-2 py-0.5 rounded">
                Generic
              </span>
            </div>
          </div>
        </div>

        {/* ── Divider Arrow ── */}
        <div className="hidden md:flex flex-col items-center justify-center gap-2 px-2">
          <div className="h-px flex-1 bg-gradient-to-b from-transparent via-border/50 to-transparent w-px" />
          <div className="text-foreground/20 text-xl rotate-90 md:rotate-0">→</div>
          <div className="h-px flex-1 bg-gradient-to-b from-transparent via-border/50 to-transparent w-px" />
        </div>

        {/* ── After ── */}
        <div className="flex flex-col items-center gap-3 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-mono text-background uppercase tracking-[0.2em] bg-foreground px-2.5 py-1 rounded-full flex items-center gap-1.5">
              Aura Render
              <span className="w-1.5 h-1.5 rounded-full bg-background/70 animate-pulse" />
            </span>
            <span className="text-[9px] font-mono text-foreground/30 uppercase tracking-widest">AI Generated</span>
          </div>

          <div className="w-full aspect-square relative border border-foreground/20 rounded-lg overflow-hidden bg-white/[0.02] group animate-glow-pulse">
            <div className="absolute inset-0 bg-gradient-to-t from-transparent via-transparent to-white/[0.03] z-10 pointer-events-none" />
            {showNew ? (
              <img
                src={newSrc}
                alt={productTitle ? `Aura luxury render of ${productTitle}` : "Aura luxury render"}
                className="w-full h-full object-contain transition-transform duration-700 group-hover:scale-105"
                onError={() => setNewErr(true)}
              />
            ) : (
              <ImagePlaceholder
                label="Generation pending or failed"
                title="Re-run analysis to generate luxury render"
              />
            )}
            <div className="absolute bottom-3 right-3 z-20">
              <span className="text-[9px] font-mono text-white/50 uppercase tracking-widest bg-black/40 px-2 py-0.5 rounded">
                Luxury
              </span>
            </div>
          </div>

          {/* Download button — only shown when we have a real generated image */}
          {showNew && newImage?.startsWith("data:") && (
            <button
              onClick={() => {
                const link = document.createElement("a");
                link.href = newSrc;
                link.download = `aura_render_${Date.now()}.png`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
              }}
              className="flex items-center gap-2 px-4 py-2 text-[10px] font-mono text-background bg-foreground rounded-full hover:bg-foreground/80 transition-all hover:scale-[1.02] uppercase tracking-widest"
            >
              <Download className="w-3.5 h-3.5" />
              Download Render
            </button>
          )}
        </div>
      </div>

      {productTitle && (
        <p className="text-center text-xs font-mono text-foreground/30 uppercase tracking-[0.2em]">
          Analyzed: <span className="text-foreground/50">{productTitle}</span>
        </p>
      )}
    </div>
  );
}

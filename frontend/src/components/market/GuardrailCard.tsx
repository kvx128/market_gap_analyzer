"use client";
import { formatCurrency } from "./KpiCard";

interface DemographicGuardrail {
  demographicTamAnnualLow: number; demographicTamAnnualMid: number;
  demographicTamAnnualHigh: number; demographicTamMonthlyMid: number;
  zipfVsDemographicRatio: number;
  guardrailStatus: "within_bounds"|"conservative"|"exceeds_ceiling";
  guardrailNote: string;
}

interface GuardrailCardProps {
  demographic: DemographicGuardrail;
  totalMarketAnnual: number;
  currencySymbol: string;
  currency: string;
  category: string;
}

const STATUS_STYLE = {
  within_bounds:    { border:"border-green-500/20",  bg:"bg-green-500/[0.04]",  dot:"bg-green-400",  label:"Within Bounds",   text:"text-green-400" },
  conservative:     { border:"border-blue-500/20",   bg:"bg-blue-500/[0.04]",   dot:"bg-blue-400",   label:"Conservative",    text:"text-blue-400"  },
  exceeds_ceiling:  { border:"border-amber-500/20",  bg:"bg-amber-500/[0.04]",  dot:"bg-amber-400",  label:"Exceeds Ceiling", text:"text-amber-400" },
};

export default function GuardrailCard({demographic, totalMarketAnnual, currencySymbol, currency, category}: GuardrailCardProps) {
  const s   = STATUS_STYLE[demographic.guardrailStatus];
  const fmt = (n:number) => formatCurrency(n, currencySymbol, currency);
  const pct = Math.round(demographic.zipfVsDemographicRatio * 100);

  return (
    <div className={`border ${s.border} ${s.bg} rounded-lg p-5 space-y-4`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[9px] font-mono text-foreground/30 uppercase tracking-[0.2em]">Demographic Triangulation</p>
          <p className="text-base font-light text-foreground/80">Bottom-Up Guardrail</p>
        </div>
        <span className={`flex items-center gap-1.5 text-[9px] font-mono border px-2.5 py-1 rounded-full ${s.border} ${s.text}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />{s.label}
        </span>
      </div>

      {/* Ratio bar */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-[9px] font-mono text-foreground/30">
          <span>Bottom-up macro TAM (low → high)</span>
          <span>Your estimate = {pct}% of macro</span>
        </div>
        <div className="relative h-2 bg-white/5 rounded-full overflow-hidden">
          {/* Macro range */}
          <div className="absolute inset-0 rounded-full bg-white/[0.04]" />
          {/* Your estimate marker */}
          <div
            className={`absolute top-0 h-full w-1 rounded-full ${s.dot}`}
            style={{ left: `${Math.min(95, Math.max(1, pct))}%` }}
          />
        </div>
        <div className="flex justify-between text-[9px] font-mono text-foreground/20">
          <span>{fmt(demographic.demographicTamAnnualLow)}/yr</span>
          <span className={`font-medium ${s.text}`}>{fmt(totalMarketAnnual)}/yr (estimate)</span>
          <span>{fmt(demographic.demographicTamAnnualHigh)}/yr</span>
        </div>
      </div>

      {/* KPIs row */}
      <div className="grid grid-cols-3 gap-3 pt-1 border-t border-border/10">
        <div>
          <p className="text-[8px] font-mono text-foreground/25 uppercase tracking-widest">Macro Low</p>
          <p className="text-sm font-light text-foreground/60">{fmt(demographic.demographicTamAnnualLow)}/yr</p>
        </div>
        <div>
          <p className="text-[8px] font-mono text-foreground/25 uppercase tracking-widest">Macro Mid</p>
          <p className="text-sm font-light text-foreground/60">{fmt(demographic.demographicTamAnnualMid)}/yr</p>
        </div>
        <div>
          <p className="text-[8px] font-mono text-foreground/25 uppercase tracking-widest">Macro High</p>
          <p className="text-sm font-light text-foreground/60">{fmt(demographic.demographicTamAnnualHigh)}/yr</p>
        </div>
      </div>

      {/* Note */}
      <p className="text-[10px] font-mono text-foreground/35 leading-relaxed">{demographic.guardrailNote}</p>

      <p className="text-[9px] font-mono text-foreground/18 uppercase tracking-widest">
        Macro TAM sourced from total {category} e-commerce category share of regional market. Acts as a physical ceiling check — not a replacement for the Zipf estimate.
      </p>
    </div>
  );
}

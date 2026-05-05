import { useEffect, useState } from "react";

interface LoadingTerminalProps {
  statusMessage: string;
}

export default function LoadingTerminal({ statusMessage }: LoadingTerminalProps) {
  const [dots, setDots] = useState("");

  useEffect(() => {
    const interval = setInterval(() => {
      setDots((prev) => (prev.length >= 3 ? "" : prev + "."));
    }, 500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="w-full max-w-2xl mx-auto my-12 bg-background border border-border/50 rounded-lg p-6 shadow-2xl relative overflow-hidden">
      {/* Decorative scanline effect */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(245,245,247,0.02)_1px,transparent_1px)] bg-[size:100%_4px] pointer-events-none opacity-20"></div>
      
      <div className="flex items-center gap-3 mb-4 border-b border-border/30 pb-3">
        <div className="flex gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-border"></div>
          <div className="w-2.5 h-2.5 rounded-full bg-border"></div>
          <div className="w-2.5 h-2.5 rounded-full bg-border"></div>
        </div>
        <div className="text-xs font-mono text-foreground/40 uppercase tracking-widest">Aura System Interface</div>
      </div>

      <div className="font-mono text-sm space-y-2">
        <div className="text-foreground/60 flex items-start gap-2">
          <span className="text-foreground/40">{">"}</span>
          <p>Initializing analysis protocols...</p>
        </div>
        <div className="text-foreground/80 flex items-start gap-2">
          <span className="text-foreground/60">{">"}</span>
          <p className="flex w-full">
            <span>{statusMessage}</span>
            <span className="w-8 inline-block">{dots}</span>
          </p>
        </div>
        <div className="animate-pulse w-2 h-4 bg-foreground/80 mt-2 inline-block"></div>
      </div>
    </div>
  );
}

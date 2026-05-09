import { Sparkles, ArrowRight } from "lucide-react";
import { FormEvent, useState } from "react";

interface SearchHeroProps {
  onSearch: (url: string) => void;
}

const DEMO_URL = "https://www.amazon.in/dp/B0CBBB5843";

export default function SearchHero({ onSearch }: SearchHeroProps) {
  const [url, setUrl] = useState("");
  const [focused, setFocused] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (url.trim()) {
      onSearch(url.trim());
    }
  };

  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 space-y-10 w-full max-w-3xl mx-auto animate-fade-in-up">

      {/* Heading group */}
      <div className="text-center space-y-5">
        <div className="inline-flex items-center gap-2 border border-amber-500/20 bg-amber-500/5 px-3 py-1.5 rounded-full mb-2">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
          <span className="text-[9px] font-mono text-amber-400/80 uppercase tracking-[0.2em]">
            Aura Intelligence Engine
          </span>
        </div>

        <h1 className="text-5xl md:text-6xl font-extralight tracking-tight text-foreground leading-[1.1]">
          Elevate Your{" "}
          <span className="bg-gradient-to-r from-foreground via-foreground/80 to-foreground/50 bg-clip-text text-transparent">
            Market
          </span>
        </h1>

        <p className="text-foreground/50 text-base font-light leading-relaxed max-w-xl mx-auto">
          Paste any Amazon product URL. Aura scrapes the competitive landscape,
          identifies the aesthetic gap, and generates a luxury brand identity — in under 90 seconds.
        </p>
      </div>

      {/* Search Form */}
      <form
        onSubmit={handleSubmit}
        className={`relative w-full flex items-center bg-white/[0.03] border rounded-full overflow-hidden transition-all duration-300 ${
          focused
            ? "border-foreground/30 shadow-[0_0_0_1px_rgba(201,168,76,0.15),0_0_24px_rgba(201,168,76,0.06)]"
            : "border-border/50 hover:border-border"
        }`}
      >
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="https://www.amazon.in/dp/..."
          className="flex-1 bg-transparent text-foreground placeholder:text-foreground/20 px-6 py-4 outline-none font-light text-sm w-full"
          required
        />
        <button
          type="submit"
          className="flex items-center gap-2 bg-foreground text-background px-6 py-4 font-medium text-sm transition-all hover:bg-foreground/90 active:scale-[0.98] whitespace-nowrap rounded-full"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Analyze Market</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </form>

      {/* Demo URL hint */}
      <div className="flex items-center gap-3 text-[10px] font-mono text-foreground/30">
        <span className="uppercase tracking-widest">Try a demo URL:</span>
        <button
          type="button"
          onClick={() => setUrl(DEMO_URL)}
          className="text-foreground/50 hover:text-foreground/80 underline underline-offset-2 transition-colors truncate max-w-[200px]"
          title={DEMO_URL}
        >
          amazon.in/dp/B0CBBB5843
        </button>
      </div>
    </div>
  );
}

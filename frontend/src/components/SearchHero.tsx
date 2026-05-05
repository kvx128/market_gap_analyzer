import { Sparkles } from "lucide-react";
import { FormEvent, useState } from "react";

interface SearchHeroProps {
  onSearch: (url: string) => void;
}

export default function SearchHero({ onSearch }: SearchHeroProps) {
  const [url, setUrl] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (url.trim()) {
      onSearch(url.trim());
    }
  };

  return (
    <div className="flex flex-col items-center justify-center py-20 px-4 space-y-8 w-full max-w-3xl mx-auto">
      <div className="text-center space-y-4">
        <h1 className="text-4xl md:text-5xl font-light tracking-wide text-foreground">
          Elevate Your Market
        </h1>
        <p className="text-foreground/60 text-lg font-light tracking-wide">
          Enter an Amazon product URL to analyze competition and generate a luxury brand identity.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="relative w-full flex items-center bg-background border border-border rounded-full overflow-hidden transition-all duration-300 focus-within:border-foreground/40 hover:border-foreground/20"
      >
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://www.amazon.com/dp/B08N5WRWNW"
          className="flex-1 bg-transparent text-foreground placeholder:text-foreground/30 px-6 py-4 outline-none font-light w-full"
          required
        />
        <button
          type="submit"
          className="flex items-center gap-2 bg-foreground text-background px-6 py-4 font-medium transition-transform hover:bg-foreground/90 active:scale-[0.98]"
        >
          <span>Analyze Market</span>
          <Sparkles className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}

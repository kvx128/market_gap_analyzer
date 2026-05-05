import { Download } from "lucide-react";

interface LuxeUpgradeProps {
  originalImage?: string;
  newImage?: string;
}

export default function LuxeUpgrade({ originalImage, newImage }: LuxeUpgradeProps) {
  return (
    <div className="w-full space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-light tracking-wide text-foreground">Brand Elevation</h2>
        <p className="text-foreground/50 text-sm mt-1 uppercase tracking-widest">Vision to Reality</p>
      </div>

      <div className="flex flex-col md:flex-row gap-8 items-start justify-center">
        {/* Original Image */}
        <div className="flex flex-col items-center gap-4 w-full md:w-1/2">
          <span className="text-xs font-mono text-foreground/60 uppercase tracking-widest bg-border/50 px-3 py-1 rounded-full">
            Current Brand
          </span>
          <div className="w-full aspect-square relative border border-border/50 rounded-lg overflow-hidden bg-background/50 flex items-center justify-center group">
            <div className="absolute inset-0 bg-gradient-to-tr from-black/20 to-transparent z-10 pointer-events-none"></div>
            {originalImage ? (
              <img src={originalImage} alt="Original Product" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
            ) : (
              <span className="text-foreground/30 font-light">Awaiting Data</span>
            )}
          </div>
        </div>

        {/* Aura Render */}
        <div className="flex flex-col items-center gap-4 w-full md:w-1/2">
          <span className="text-xs font-mono text-foreground uppercase tracking-widest bg-foreground text-background px-3 py-1 rounded-full flex items-center gap-2">
            Aura Render
            <span className="w-1.5 h-1.5 rounded-full bg-background animate-pulse"></span>
          </span>
          <div className="w-full aspect-square relative border border-border rounded-lg overflow-hidden bg-background flex items-center justify-center group shadow-[0_0_30px_rgba(245,245,247,0.03)]">
            <div className="absolute inset-0 bg-gradient-to-tr from-white/5 to-transparent z-10 pointer-events-none"></div>
            {newImage ? (
              <img src={newImage} alt="Aura Render" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
            ) : (
              <span className="text-foreground/30 font-light">Generating...</span>
            )}
          </div>
          {newImage && (
            <button 
              onClick={() => {
                const link = document.createElement("a");
                link.href = newImage;
                link.download = "aura_render.jpg";
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
              }}
              className="mt-4 flex items-center gap-2 px-4 py-2 text-xs font-mono text-background bg-foreground rounded hover:bg-foreground/80 transition-colors uppercase tracking-widest"
            >
              <Download className="w-4 h-4" /> Download Render
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

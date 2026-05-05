import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { scrapeMarketData } from "./services/scraper";
import { analyzeMarketData } from "./services/analyzer";
import { generateLuxuryRender } from "./services/generator";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json());

// --- Demo Mode Data ---
// Pre-cached response for a Polo Shirt product. Use this when ?demo=true is passed.
const DEMO_RESPONSE = {
  topCompetitors: [
    { title: "XYXX Polo Shirt (Blue)", price: "₹899", estRevenue: "₹2,24,750", imageUrl: "https://m.media-amazon.com/images/I/61UiEYBMCCL._AC_UL320_.jpg", aestheticScore: 4 },
    { title: "Peter England Polo", price: "₹1,299", estRevenue: "₹5,84,550", imageUrl: "https://m.media-amazon.com/images/I/71EzFiblHSL._AC_UL320_.jpg", aestheticScore: 6 },
    { title: "U.S. Polo Assn. Polo", price: "₹1,499", estRevenue: "₹8,24,450", imageUrl: "https://m.media-amazon.com/images/I/81bPBpfWH4L._AC_UL320_.jpg", aestheticScore: 7 },
    { title: "Lacoste Classic Polo", price: "₹4,995", estRevenue: "₹12,48,750", imageUrl: "https://m.media-amazon.com/images/I/71d5yYSHKnL._AC_UL320_.jpg", aestheticScore: 8 },
    { title: "Allen Solly Polo", price: "₹799", estRevenue: "₹1,79,775", imageUrl: "https://m.media-amazon.com/images/I/71k9GHVPNLL._AC_UL320_.jpg", aestheticScore: 5 },
  ],
  targetProduct: {
    title: "XYXX Polo Shirt (Blue) — Aesthetic Gap Detected",
    price: "₹899",
    estRevenue: "₹2,24,750/mo",
    imageUrl: "https://m.media-amazon.com/images/I/61UiEYBMCCL._AC_UL320_.jpg",
    aestheticScore: 4,
  },
  luxuryRenderUrl: "https://loremflickr.com/800/800/" + encodeURIComponent("polo shirt luxury minimalist"),
  revenueOpportunity: "Est. +34% Revenue Lift",
  competitorKillStrategy: "Exploit Lacoste's premium price gap by positioning XYXX as the 'accessible luxury' polo with superior minimalist photography and a direct band-collar USP.",
  luxuryTagline: "Refined. Effortless. Yours.",
};

app.post("/api/analyze", async (req, res) => {
  try {
    const { url, demo } = req.body;

    // --- Demo Mode ---
    if (demo === true) {
      console.log(`\n--- DEMO MODE: Returning cached Polo Shirt data ---`);
      return res.json(DEMO_RESPONSE);
    }

    if (!url) {
      return res.status(400).json({ error: "URL is required" });
    }

    console.log(`\n--- Starting Analysis for: ${url} ---`);

    // 1. Scrape
    const scrapedData = await scrapeMarketData(url);

    // 2. Analyze
    const analysisResult = await analyzeMarketData(scrapedData);
    const { targetProduct, topList, revenueOpportunity, competitorKillStrategy, luxuryTagline } = analysisResult;

    // 3. Generate
    console.log(`[Flow] Generating render for target product: ${targetProduct.title}`);
    const luxuryRenderUrl = await generateLuxuryRender(targetProduct.title);
    console.log(`[Flow] Step 3: Generation complete.`);

    console.log(`--- Analysis Complete ---\n`);

    // 4. Return (using topCompetitors for frontend compatibility)
    return res.json({
      topCompetitors: topList,
      targetProduct,
      luxuryRenderUrl,
      revenueOpportunity,
      competitorKillStrategy,
      luxuryTagline,
    });
  } catch (error) {
    console.error("[Flow] Error during analysis:", error);
    return res.status(500).json({ error: "An error occurred during analysis" });
  }
});

app.listen(PORT, () => {
  console.log(`Backend orchestration layer running on http://localhost:${PORT}`);
});

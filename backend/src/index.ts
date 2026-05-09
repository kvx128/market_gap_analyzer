import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import https from "https";
import http from "http";
import { scrapeMarketData } from "./services/scraper";
import { analyzeMarketData } from "./services/analyzer";
import { generateLuxuryRender } from "./services/generator";
import { scrapeBestsellers } from "./services/bestsellersScraper";
import { buildMarketSummary, detectRegion, detectCategory } from "./services/estimator";


dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json());

// ---------------------------------------------------------------------------
// Demo Mode — pre-cached full dataset, zero API calls
// All new fields (brandingGaps, transformationReasoning, etc.) included.
// ---------------------------------------------------------------------------

const DEMO_RESPONSE = {
  topCompetitors: [
    {
      title: "XYXX Men's Nova Polo Shirt",
      price: "₹899",
      priceValue: 899,
      estRevenue: "₹2,24,750/mo",
      reviewCount: 3330,
      rating: 4.1,
      imageUrl: "",
      productUrl: "https://www.amazon.in/dp/B0CBBB5843",
      aestheticScore: 3,
    },
    {
      title: "Allen Solly Men's Polo Shirt",
      price: "₹799",
      priceValue: 799,
      estRevenue: "₹1,79,775/mo",
      reviewCount: 3000,
      rating: 4.2,
      imageUrl: "",
      productUrl: "https://www.amazon.in/s?k=allen+solly+polo",
      aestheticScore: 5,
    },
    {
      title: "Peter England Men's Polo Shirt",
      price: "₹1,299",
      priceValue: 1299,
      estRevenue: "₹5,84,550/mo",
      reviewCount: 6000,
      rating: 4.0,
      imageUrl: "",
      productUrl: "https://www.amazon.in/s?k=peter+england+polo",
      aestheticScore: 6,
    },
    {
      title: "U.S. Polo Assn. Classic Polo",
      price: "₹1,499",
      priceValue: 1499,
      estRevenue: "₹8,24,450/mo",
      reviewCount: 7333,
      rating: 4.3,
      imageUrl: "",
      productUrl: "https://www.amazon.in/s?k=us+polo+assn",
      aestheticScore: 7,
    },
    {
      title: "Lacoste L.12.12 Classic Polo",
      price: "₹4,995",
      priceValue: 4995,
      estRevenue: "₹12,48,750/mo",
      reviewCount: 3330,
      rating: 4.6,
      imageUrl: "",
      productUrl: "https://www.amazon.in/s?k=lacoste+polo",
      aestheticScore: 9,
    },
  ],
  targetProduct: {
    title: "XYXX Men's Nova Polo Shirt — Aesthetic Gap Detected",
    price: "₹899",
    priceValue: 899,
    estRevenue: "₹2,24,750/mo",
    reviewCount: 3330,
    rating: 4.1,
    imageUrl: "",
    productUrl: "https://www.amazon.in/dp/B0CBBB5843",
    aestheticScore: 3,
  },
  luxuryRenderUrl: "/fallback-render.jpg",
  revenueOpportunity: "Est. +34% Revenue Lift",
  revenueOpportunityReason:
    "Products at this price point (₹899) with editorial photography and a consistent luxury visual identity command 30–40% higher conversion rates in India's premium casual wear segment — a gap XYXX is currently leaving on the table.",
  competitorKillStrategy:
    "Exploit Lacoste's ₹4,095 price gap: position XYXX as the accessible luxury polo with superior minimalist studio photography and a band-collar USP that Lacoste lacks.",
  luxuryTagline: "Refined. Effortless. Yours.",
  brandingGaps: [
    "Cluttered model background reduces perceived premium value vs. competitor studio shots",
    "No consistent brand color palette across the Amazon listing",
    "Product photography is catalog-grade — lacks editorial lighting and composition",
    "Product title is keyword-stuffed ('100% Combed Cotton Regular Fit') rather than brand-forward",
    "Zero lifestyle imagery — purely functional presentation signals a mass-market product",
  ],
  transformationReasoning:
    "XYXX already has strong traction (3,330+ reviews) at ₹899, proving product-market fit. The barrier to the next revenue tier is perception, not product quality. By repositioning with clean studio photography and an editorial visual identity, XYXX can capture high-intent shoppers who currently bypass it for US Polo Assn (₹1,499) or Lacoste (₹4,995) — despite XYXX offering comparable fabric quality at a third of the price.",
};

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// ---------------------------------------------------------------------------
// Image proxy — fetches CDN images server-side to bypass browser hotlink protection
// Usage: GET /api/proxy-image?url=<encoded-url>
// ---------------------------------------------------------------------------

app.get("/api/proxy-image", (req, res) => {
  const raw = req.query.url as string;
  if (!raw) return res.status(400).send("url param required");

  let targetUrl: string;
  try {
    targetUrl = decodeURIComponent(raw);
    new URL(targetUrl); // validate
  } catch {
    return res.status(400).send("Invalid URL");
  }

  const protocol = targetUrl.startsWith("https") ? https : http;
  const proxyReq = protocol.get(
    targetUrl,
    {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36",
        Referer: (() => { try { const u = new URL(targetUrl); return u.origin + "/"; } catch { return "https://www.google.com/"; } })(),
        Accept: "image/webp,image/apng,image/*,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Cache-Control": "no-cache",
      },
    },
    (proxyRes) => {
      const contentType = proxyRes.headers["content-type"] || "image/jpeg";
      if (!contentType.startsWith("image/")) {
        return res.status(422).send("Not an image");
      }
      res.setHeader("Content-Type", contentType);
      res.setHeader("Cache-Control", "public, max-age=86400");
      res.setHeader("Access-Control-Allow-Origin", "http://localhost:3000");
      proxyRes.pipe(res);
    }
  );

  proxyReq.on("error", (err) => {
    console.error("[Proxy] Failed to fetch image:", err.message);
    res.status(502).send("Failed to fetch image");
  });

  proxyReq.setTimeout(10000, () => {
    proxyReq.destroy();
    res.status(504).send("Image fetch timed out");
  });
});

app.post("/api/analyze", async (req, res) => {
  try {
    const { url, demo } = req.body;

    // --- Demo Mode ---
    if (demo === true) {
      console.log(`\n--- DEMO MODE: Returning cached dataset ---`);
      return res.json(DEMO_RESPONSE);
    }

    if (!url || typeof url !== "string") {
      return res.status(400).json({ error: "A valid URL is required." });
    }

    console.log(`\n--- Starting Analysis for: ${url} ---`);

    // 1. Scrape (product URL + competitor search)
    const scrapedData = await scrapeMarketData(url);

    // 2. Analyze with gemini-2.5-flash
    // Returns: product data, topList, revenueOpportunity, imageGenerationPrompt, reviewMultiplier
    // Revenue is calculated in the analyzer using: reviewCount × reviewMultiplier × priceValue
    const analysisResult = await analyzeMarketData(scrapedData, url);
    const {
      targetProduct,
      topList,
      revenueOpportunity,
      revenueOpportunityReason,
      competitorKillStrategy,
      luxuryTagline,
      brandingGaps,
      transformationReasoning,
      imageGenerationPrompt,
      instagramCaption,
    } = analysisResult;

    // Always use the directly-scraped image URL as the product display image
    // (more reliable than whatever URL Gemini extracted from markdown)
    if (scrapedData.scrapedImageUrl) {
      targetProduct.imageUrl = scrapedData.scrapedImageUrl;
    }

    // 3. Generate luxury render using gemini-2.0-flash-exp (image modality)
    // The imageGenerationPrompt was crafted by gemini-2.5-flash — it knows the exact product category.
    // originalImageUrl is passed as a visual reference so the model sees what to re-photograph.
    const imageAnchor = scrapedData.scrapedImageUrl || targetProduct.imageUrl || undefined;
    console.log(`[Flow] Starting image generation for: "${targetProduct.title.slice(0, 60)}"`);
    console.log(`[Flow] Prompt snippet: "${imageGenerationPrompt.slice(0, 100)}..."`);
    console.log(`[Flow] Image anchor: ${imageAnchor ? imageAnchor.slice(0, 80) : "(none — text-only)"}`);

    const luxuryRenderUrl = await generateLuxuryRender({
      productTitle: targetProduct.title,
      imageGenerationPrompt,
      originalImageUrl: imageAnchor,
    });

    console.log(`[Flow] Image generation: ${luxuryRenderUrl ? "✓ success" : "✗ failed (returning null)"}`);
    console.log(`--- Analysis Complete ---\n`);

    return res.json({
      topCompetitors: topList,
      targetProduct,
      luxuryRenderUrl: luxuryRenderUrl || null, // null = frontend shows placeholder, NOT a polo shirt
      revenueOpportunity,
      revenueOpportunityReason,
      competitorKillStrategy,
      luxuryTagline,
      instagramCaption,
      brandingGaps,
      transformationReasoning,
    });
  } catch (error) {
    console.error("[Flow] Unhandled error:", error);
    return res.status(500).json({
      error: "An unexpected error occurred during analysis. Please try again.",
    });
  }
});


// ---------------------------------------------------------------------------
// /api/market — Category TAM Intelligence
// ---------------------------------------------------------------------------

// Pre-baked demo dataset (shoes/India — mirrors the reference project output)
const DEMO_MARKET_RESPONSE = {
  region: { region: "india", currency: "INR", symbol: "₹", flag: "🇮🇳", onlinePct: 0.12, amazonOfOnline: 0.30 },
  category: "shoes",
  detectionSource: "url",
  channelNotes: "Flipkart/Myntra heavy; Amazon share smaller.",
  amazonSharePct: 18,
  scaleFactor: 3.5,
  products: [
    { rank: 1,  title: "Nike Mens Revolution 7 Running Shoes",       price: 0,    rating: 4.2, reviews: 2289,  unitsPerDay: 412, monthlyRevenue: 0,       annualRevenue: 0,        revenueShare: 0,    modelUsed: "hybrid" },
    { rank: 2,  title: "Red Tape Men Pull On Clogs",                 price: 499,  rating: 4.0, reviews: 2584,  unitsPerDay: 38,  monthlyRevenue: 568860,  annualRevenue: 6826320,  revenueShare: 7.5,  modelUsed: "hybrid" },
    { rank: 3,  title: "Frido Cloud Comfort Slippers",               price: 949,  rating: 4.1, reviews: 1249,  unitsPerDay: 16,  monthlyRevenue: 455520,  annualRevenue: 5466240,  revenueShare: 6.0,  modelUsed: "hybrid" },
    { rank: 4,  title: "DOCTOR EXTRA SOFT Care Diabetic Orthopedic", price: 406,  rating: 4.0, reviews: 59462, unitsPerDay: 122, monthlyRevenue: 1485960, annualRevenue: 17831520, revenueShare: 19.6, modelUsed: "hybrid" },
    { rank: 5,  title: "DOCTOR HEALTH SUPER SOFT Women's Orthopedic",price: 569,  rating: 4.0, reviews: 584,   unitsPerDay: 15,  monthlyRevenue: 256050,  annualRevenue: 3072600,  revenueShare: 3.4,  modelUsed: "hybrid" },
    { rank: 6,  title: "Liberty Force 10 School Shoes for Kids",      price: 349,  rating: 3.8, reviews: 4923,  unitsPerDay: 35,  monthlyRevenue: 366450,  annualRevenue: 4397400,  revenueShare: 4.8,  modelUsed: "hybrid" },
    { rank: 7,  title: "ASIAN Men's Wonder-13 Sports Running Shoes",  price: 559,  rating: 4.0, reviews: 110776,unitsPerDay: 206, monthlyRevenue: 3454620, annualRevenue: 41455440, revenueShare: 45.5, modelUsed: "hybrid" },
    { rank: 8,  title: "Reebok Men's Running Shoes - Stride Runner",  price: 1249, rating: 3.8, reviews: 6819,  unitsPerDay: 12,  monthlyRevenue: 449640,  annualRevenue: 5395680,  revenueShare: 5.9,  modelUsed: "hybrid" },
    { rank: 9,  title: "YOHO ArchFlex Orthopedic Slippers",           price: 599,  rating: 4.1, reviews: 2422,  unitsPerDay: 10,  monthlyRevenue: 179700,  annualRevenue: 2156400,  revenueShare: 2.4,  modelUsed: "hybrid" },
    { rank: 10, title: "Puma Unisex Adult Smashic Sneaker",           price: 1569, rating: 4.0, reviews: 4165,  unitsPerDay: 8,   monthlyRevenue: 376560,  annualRevenue: 4518720,  revenueShare: 5.0,  modelUsed: "hybrid" },
  ],
  top10MonthlyRevenue:      7593360,
  top10AnnualRevenue:       91120320,
  avgProductRevenueMonthly: 759336,
  topProductRevenue:        3454620,
  topProductTitle:          "ASIAN Men's Wonder-13 Sports Running Shoes",
  totalProductsAnalyzed:    10,
  algebraicTamMonthly:      11830649,
  algebraicTamAnnual:       141967797,
  algebraicTotalMarketMonthly: 65725827,
  algebraicTotalMarketAnnual:  788709924,
  algebraicMultiplier:      1.558,
  algebraicBeta:            1.329,
  algebraicK:               0.5,
  algebraicMaxRank:         271,
  estimatedAmazonMonthly:   26576760,
  estimatedAmazonAnnual:    318921120,
  totalMarketMonthly:       147648667,
  totalMarketAnnual:        1771784004,
  totalMarketMonthlyLow:    106307040,
  totalMarketMonthlyHigh:   221473000,
  hasVelocityData:          false,
  velocityProductCount:     0,
  categoryReviewMultiplier: { low: 60, mid: 72, high: 85, label: "Footwear — standard (60–85×)" },
  categoryBsrAnchor:        { rank1: 1500, decay: 0.85 },
  demographic: {
    demographicTamAnnualLow:  232000000000,
    demographicTamAnnualMid:  464000000000,
    demographicTamAnnualHigh: 522000000000,
    demographicTamMonthlyMid: 38666666667,
    zipfVsDemographicRatio:   0.004,
    guardrailStatus:          "conservative",
    guardrailNote:            "ℹ BSR top-10 sample is 0.4% of macro TAM — likely a sub-niche or a single sub-category page.",
  },
  currencySymbol:           "₹",
  currency:                 "INR",
  scrapedVia:               "demo",
};


app.post("/api/market", async (req, res) => {
  try {
    const { url, demo } = req.body;

    if (demo === true) {
      console.log(`\n--- MARKET DEMO MODE ---`);
      return res.json(DEMO_MARKET_RESPONSE);
    }

    if (!url || typeof url !== "string") {
      return res.status(400).json({ error: "A valid Amazon Best Sellers URL is required." });
    }

    console.log(`\n--- Market Analysis: ${url} ---`);
    const { products, region, category, detectionSource, scrapedVia } = await scrapeBestsellers(url);
    const summary = buildMarketSummary(products, region, category, detectionSource);

    return res.json({ ...summary, scrapedVia });
  } catch (error) {
    console.error("[Market] Unhandled error:", error);
    return res.status(500).json({ error: "Market analysis failed. Please try again." });
  }
});

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

app.listen(PORT, () => {
  console.log(`\nAura Backend running on http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health\n`);
});

export { app }; // exported for integration tests

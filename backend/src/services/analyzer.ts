import axios from "axios";
import dotenv from "dotenv";
import { ScrapedMarketData } from "./scraper";
import crypto from "crypto";
import fs from "fs";
import path from "path";

dotenv.config();

// ---------------------------------------------------------------------------
// Simple analysis cache — keyed by MD5(url), stores Gemini's raw JSON response
// This avoids re-running expensive LLM calls for the same URL.
// Images are NOT cached here (data URLs are too large).
// ---------------------------------------------------------------------------
const ANALYSIS_CACHE_DIR = path.join(__dirname, "../../cache/analysis");

function md5(s: string) {
    return crypto.createHash("md5").update(s).digest("hex");
}

function ensureAnalysisCacheDir() {
    if (!fs.existsSync(ANALYSIS_CACHE_DIR)) fs.mkdirSync(ANALYSIS_CACHE_DIR, { recursive: true });
}

function readAnalysisCache(url: string): RawAnalysis | null {
    try {
        ensureAnalysisCacheDir();
        const file = path.join(ANALYSIS_CACHE_DIR, `${md5(url)}.json`);
        if (!fs.existsSync(file)) return null;
        const raw = fs.readFileSync(file, "utf8");
        const parsed = JSON.parse(raw);
        // Invalidate if older than 12 hours
        if (parsed.__cachedAt && Date.now() - parsed.__cachedAt > 12 * 60 * 60 * 1000) {
            fs.unlinkSync(file);
            return null;
        }
        return parsed as RawAnalysis;
    } catch {
        return null;
    }
}

function writeAnalysisCache(url: string, data: RawAnalysis) {
    try {
        ensureAnalysisCacheDir();
        const file = path.join(ANALYSIS_CACHE_DIR, `${md5(url)}.json`);
        fs.writeFileSync(file, JSON.stringify({ ...data, __cachedAt: Date.now() }, null, 2));
    } catch (e) {
        console.warn("[Analyzer] Could not write analysis cache:", (e as Error).message);
    }
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface AnalyzedProduct {
    title: string;
    price: string;          // formatted string e.g. "₹899"
    priceValue: number;     // numeric — used for code-side revenue calculation
    estRevenue: string;     // formatted: "₹2,24,750/mo" — calculated in code, NOT by Gemini
    reviewCount: number;    // raw review count from the listing
    rating: number;         // 1.0–5.0 actual star rating
    imageUrl: string;
    productUrl: string;     // Amazon product link
    aestheticScore: number; // 1–10
}

export interface AnalysisResult {
    targetProduct: AnalyzedProduct;
    topList: AnalyzedProduct[];
    revenueOpportunity: string;
    revenueOpportunityReason: string;
    competitorKillStrategy: string;
    luxuryTagline: string;
    brandingGaps: string[];
    transformationReasoning: string;
    /** Crafted by Gemini Flash — fed directly into the image generation model */
    imageGenerationPrompt: string;
    /** Crafted by Gemini Flash for social media export */
    instagramCaption: string;
}

// What Gemini Flash actually returns — revenue is calculated in code from this
interface RawAnalysis {
    targetProduct: {
        title: string;
        price: string;
        priceValue: number;
        reviewCount: number;
        rating: number;
        imageUrl: string;
        productUrl: string;
        aestheticScore: number;
    };
    topList: Array<{
        title: string;
        price: string;
        priceValue: number;
        reviewCount: number;
        rating: number;
        imageUrl: string;
        productUrl: string;
        aestheticScore: number;
    }>;
    /** e.g. "Est. +34% Revenue Lift" — Gemini provides the % insight, not a calculation */
    revenueOpportunity: string;
    revenueOpportunityReason: string;
    competitorKillStrategy: string;
    luxuryTagline: string;
    instagramCaption: string;
    brandingGaps: string[];
    transformationReasoning: string;
    /**
     * Category-specific review-to-sales multiplier.
     * Gemini returns the RIGHT multiplier for the category based on purchase/review friction.
     * Code then calculates: estRevenue = reviewCount × reviewMultiplier × priceValue
     * Examples: electronics 30-50, fashion 60-80, consumables 100-150.
     */
    reviewMultiplier: number;
    /**
     * A fully-crafted image generation prompt for the image model (Imagen / Gemini image gen).
     * Describes: the exact product, studio setup, lighting, style, what NOT to generate.
     */
    imageGenerationPrompt: string;
    __cachedAt?: number;
}

// ---------------------------------------------------------------------------
// Revenue calculation — NEVER done by Gemini, always in code
// ---------------------------------------------------------------------------

/** Format a number as Indian currency string: ₹12,34,567 */
function formatInrLakh(amount: number): string {
    const rounded = Math.round(amount);
    if (rounded >= 1_00_00_000) {
        return `₹${(rounded / 1_00_00_000).toFixed(1)} Cr`;
    }
    if (rounded >= 1_00_000) {
        return `₹${(rounded / 1_00_000).toFixed(1)} L`;
    }
    return `₹${rounded.toLocaleString("en-IN")}`;
}

function calcRevenue(reviewCount: number, multiplier: number, priceValue: number): string {
    const monthly = reviewCount * multiplier * priceValue;
    return `${formatInrLakh(monthly)}/mo`;
}

// ---------------------------------------------------------------------------
// Category-aware fallback multiplier (used only if Gemini doesn't return one)
// ---------------------------------------------------------------------------

function getDefaultMultiplier(categoryHint: string): number {
    const c = categoryHint.toLowerCase();
    if (/electronic|laptop|phone|tablet|gadget|headphone/.test(c)) return 40;
    if (/shoe|sneaker|boot|footwear|sandal/.test(c)) return 65;
    if (/shirt|polo|tshirt|apparel|fashion|cloth|dress/.test(c)) return 70;
    if (/beauty|skincare|serum|cream|cosmetic/.test(c)) return 110;
    if (/supplement|vitamin|protein|health/.test(c)) return 120;
    if (/book|novel|stationery/.test(c)) return 25;
    return 60; // default
}

// ---------------------------------------------------------------------------
// URL-aware fallback — NO polo shirt defaults here
// ---------------------------------------------------------------------------

function buildFallback(sourceUrl: string, multiplier = 65): AnalysisResult {
    const u = sourceUrl.toLowerCase();

    if (/shoe|footwear|sandal|sneaker|boot|slipper/.test(u)) {
        const m = multiplier;
        return {
            targetProduct: {
                title: "Campus Comet Running Shoes",
                price: "₹999", priceValue: 999,
                estRevenue: calcRevenue(3200, m, 999),
                reviewCount: 3200, rating: 4.1, imageUrl: "", productUrl: "https://www.amazon.in", aestheticScore: 3,
            },
            topList: [
                { title: "Campus Comet", price: "₹999", priceValue: 999, estRevenue: calcRevenue(3200, m, 999), reviewCount: 3200, rating: 4.1, imageUrl: "", productUrl: "https://www.amazon.in", aestheticScore: 3 },
                { title: "Sparx SM-466", price: "₹799", priceValue: 799, estRevenue: calcRevenue(1800, m, 799), reviewCount: 1800, rating: 4.2, imageUrl: "", productUrl: "https://www.amazon.in", aestheticScore: 4 },
                { title: "Puma NRGY Comet", price: "₹3,499", priceValue: 3499, estRevenue: calcRevenue(5100, m, 3499), reviewCount: 5100, rating: 4.5, imageUrl: "", productUrl: "https://www.amazon.in", aestheticScore: 7 },
                { title: "Nike Revolution 6", price: "₹4,995", priceValue: 4995, estRevenue: calcRevenue(7200, m, 4995), reviewCount: 7200, rating: 4.7, imageUrl: "", productUrl: "https://www.amazon.in", aestheticScore: 9 },
                { title: "Adidas Duramo 10", price: "₹3,999", priceValue: 3999, estRevenue: calcRevenue(6400, m, 3999), reviewCount: 6400, rating: 4.6, imageUrl: "", productUrl: "https://www.amazon.in", aestheticScore: 8 },
            ],
            revenueOpportunity: "Est. +38% Revenue Lift",
            revenueOpportunityReason: "Running shoes at ₹999 with editorial studio photography convert 35-40% better vs. plain catalog shots. Campus currently looks budget against Puma/Nike at 3-5× the price point.",
            competitorKillStrategy: "Exploit Nike's ₹4,000 price gap — position Campus as the performance value shoe with clean white-background studio photography and sport-specific narrative.",
            luxuryTagline: "Run. Rise. Rule.",
            brandingGaps: [
                "Generic catalog imagery against busy/dark backgrounds — reduces perceived premium value",
                "No sport-specific lifestyle positioning or athlete association",
                "Product title is keyword-stuffed ('Light Weight Running Shoes For Men') rather than brand-forward",
                "No color story or variant showcase across the listing",
                "Absence of human element limits emotional connection and brand aspiration",
            ],
            transformationReasoning: "Campus has 3,200+ reviews at ₹999 proving product-market fit. The gap to the next revenue tier is purely visual — editorial white-background studio shots and a 'performance value' narrative can command 30%+ conversion uplift without a price increase.",
            imageGenerationPrompt: "Professional product photography: a pair of lightweight running shoes centered on a pure white seamless studio background. Three-point studio lighting — key light from the left, fill from the right, rim light behind for edge definition. Shoes angled at 3/4 view to show both the upper and sole profile. Ultra-sharp focus on mesh fabric texture and rubber outsole tread. No people, no background elements. Style: Nike.com hero product shot.",
            instagramCaption: "Run. Rise. Rule. ✨\n\nWe took the Campus Comet and reimagined it for the premium performance market.\nKey gap identified: Generic catalog imagery against busy backgrounds.\nElevating product photography to an editorial standard commands a 30%+ conversion uplift.\n\nThe result? Studio-grade photography that commands attention.\n\n#running #shoes #performance #editorial #branding",
        };
    }

    // Generic fallback — at minimum use the URL as a hint
    const label = sourceUrl.split("/").filter(Boolean).pop() || "product";
    return {
        targetProduct: {
            title: label.replace(/[-_]/g, " "),
            price: "₹999", priceValue: 999,
            estRevenue: calcRevenue(1500, multiplier, 999),
            reviewCount: 1500, rating: 4.0, imageUrl: "", productUrl: sourceUrl, aestheticScore: 3,
        },
        topList: [],
        revenueOpportunity: "Est. +30% Revenue Lift",
        revenueOpportunityReason: "Products with editorial photography consistently achieve higher conversion vs. catalog shots in this price segment.",
        competitorKillStrategy: "Establish premium visual identity before price-sensitive competitors can copy.",
        luxuryTagline: "Elevated. Refined.",
        brandingGaps: ["Generic product photography reduces perceived value", "No brand story or visual identity across listing"],
        transformationReasoning: "Elevating product photography to editorial standard is the fastest lever to conversion improvement without changing the product or price.",
        imageGenerationPrompt: `Professional studio product photography of a ${label.replace(/[-_]/g, " ")} on a pure white seamless background. Three-point professional lighting. Sharp detail, no people, no text overlays.`,
        instagramCaption: `Elevated. Refined. ✨\n\nWe reimagined this ${label.replace(/[-_]/g, " ")} for the premium market.\n\nThe result? Editorial-grade photography that commands attention.\n\n#premium #branding #editorial #productphotography`,
    };
}

// ---------------------------------------------------------------------------
// Main analyzer
// ---------------------------------------------------------------------------

export async function analyzeMarketData(
    scrapedData: ScrapedMarketData | string,
    sourceUrl = ""
): Promise<AnalysisResult> {
    const productMarkdown =
        typeof scrapedData === "string" ? scrapedData : scrapedData.productMarkdown;
    const competitorMarkdown =
        typeof scrapedData === "string" ? "" : scrapedData.competitorMarkdown;
    const scrapedImageUrl =
        typeof scrapedData === "string" ? "" : (scrapedData.scrapedImageUrl || "");

    // Check analysis cache first — same URL = same analysis
    const cached = readAnalysisCache(sourceUrl);
    if (cached) {
        console.log(`[Analyzer] Cache hit for URL analysis: ${sourceUrl.slice(0, 60)}`);
        return hydrateFromRaw(cached, sourceUrl, scrapedImageUrl);
    }

    const projectId = process.env.VERTEX_PROJECT_ID || "366509876542";
    const region = process.env.VERTEX_REGION || "us-central1";
    const modelName = "gemini-2.5-flash";
    const url = `https://${region}-aiplatform.googleapis.com/v1/projects/${projectId}/locations/${region}/publishers/google/models/${modelName}:generateContent?key=${process.env.GEMINI_API_KEY}`;

    const systemInstruction = `You are a luxury brand strategist and Amazon market intelligence expert.
Analyze scraped product data and identify aesthetic gaps. Return ONLY valid JSON — no markdown fences, no explanation.
CRITICAL: You return a reviewMultiplier (integer) so that code can calculate revenue accurately.
CRITICAL: You generate a detailed imageGenerationPrompt for the image generation model.`;

    const prompt = `Analyze the following Amazon product data. Source URL: ${sourceUrl || "unknown"}

CRITICAL CATEGORY RULE: ALL products in targetProduct and topList MUST be the SAME category as the URL. No mixing categories.

=== TARGET PRODUCT PAGE ===
${productMarkdown.substring(0, 20000)}

=== COMPETITOR PRODUCTS ===
${competitorMarkdown.substring(0, 30000)}

Return a JSON object with EXACTLY this structure. No markdown. No code fences. Raw JSON only.

{
  "targetProduct": {
    "title": "exact product title from the page",
    "price": "₹999",
    "priceValue": 999,
    "reviewCount": 1200,
    "rating": 4.2,
    "imageUrl": "https://...",
    "productUrl": "https://amazon.in/dp/...",
    "aestheticScore": 3
  },
  "topList": [
    {
      "title": "competitor product title",
      "price": "₹999",
      "priceValue": 999,
      "reviewCount": 0,
      "rating": 0.0,
      "imageUrl": "",
      "productUrl": "https://amazon.in/...",
      "aestheticScore": 7
    }
  ],
  "reviewMultiplier": 65,
  "revenueOpportunity": "Est. +32% Revenue Lift",
  "revenueOpportunityReason": "One specific sentence: why this % lift is achievable — cite price point, competitor gap, and market behaviour.",
  "competitorKillStrategy": "One sharp sentence: name a concrete tactic to exploit the #1 competitor's specific weakness.",
  "luxuryTagline": "3-5 word brand slogan",
  "instagramCaption": "A highly engaging, ready-to-post Instagram caption (with emojis and hashtags) that highlights the premium transformation of this product.",
  "brandingGaps": [
    "Specific visual weakness 1 (e.g. 'Cluttered dark background reduces perceived premium value by 40%')",
    "Specific visual weakness 2",
    "Specific visual weakness 3",
    "Specific visual weakness 4"
  ],
  "transformationReasoning": "2-3 sentences specific to this product's price, audience, and competitive position.",
  "imageGenerationPrompt": "A detailed, professional image generation prompt describing: the exact product type, studio setup (pure white seamless background), three-point lighting description, camera angle, what material/texture details to show, style reference brand (e.g. Nike.com), and explicit instruction of what NOT to include (no people, no text, etc.). The goal of the prompt is to improve the product apeal to the customer"
}

Rules:
- targetProduct: the product with biggest gap between revenue traction and visual quality.
- topList: EXACTLY 5 products from competitor data. Same category as target.
- reviewMultiplier: category-specific integer. Electronics: 30-50. Shoes/fashion: 60-80. Consumables: 100-150.
  DO NOT calculate revenue yourself. Just return the multiplier.
- revenueOpportunity: "Est. +XX% Revenue Lift" format. XX = realistic uplift from premium branding (typically 25-45%).
- aestheticScore: 1 (generic/cluttered) to 10 (luxury/editorial). Be accurate and varied.
- imageGenerationPrompt: CRITICAL — must explicitly name the product type, what the image must show, and what it must NOT show.
  Example: "Professional product photo of a pair of running shoes on pure white seamless studio background..."
  NOT: just "a product photo". Be specific.
`;

    try {
        const result = await axios.post(url, {
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json" },
        });

        const responseText = result.data.candidates[0].content.parts[0].text;
        console.log(`[Analyzer] Gemini analysis complete.`);
        const raw = JSON.parse(responseText) as RawAnalysis;

        // Validate key fields
        if (!raw.targetProduct?.title) throw new Error("Missing targetProduct.title in Gemini response");
        if (!raw.reviewMultiplier || typeof raw.reviewMultiplier !== "number") {
            console.warn("[Analyzer] reviewMultiplier missing — using category default");
            raw.reviewMultiplier = getDefaultMultiplier(sourceUrl);
        }
        if (!raw.imageGenerationPrompt) {
            console.warn("[Analyzer] imageGenerationPrompt missing — building fallback prompt");
            raw.imageGenerationPrompt = `Professional studio product photography of "${raw.targetProduct.title}" on a pure white seamless background. Three-point professional lighting. Ultra-sharp detail, no people, no text overlays, no background props.`;
        }

        // Cache the raw response (analysis, not image)
        writeAnalysisCache(sourceUrl, raw);

        return hydrateFromRaw(raw, sourceUrl, scrapedImageUrl);
    } catch (error) {
        console.error("[Analyzer] Gemini call failed:", (error as Error).message);
        console.warn("[Analyzer] Returning URL-aware fallback.");
        return buildFallback(sourceUrl, getDefaultMultiplier(sourceUrl));
    }
}

// ---------------------------------------------------------------------------
// Hydrate raw Gemini response → AnalysisResult (with code-calculated revenue)
// ---------------------------------------------------------------------------

function hydrateFromRaw(raw: RawAnalysis, sourceUrl: string, scrapedImageUrl = ""): AnalysisResult {
    const multiplier = raw.reviewMultiplier || getDefaultMultiplier(sourceUrl);

    const hydrateProduct = (p: RawAnalysis["topList"][0]): AnalyzedProduct => ({
        title: p.title || "",
        price: p.price || "",
        priceValue: Math.max(0, Number(p.priceValue) || 0),
        reviewCount: Math.max(0, Number(p.reviewCount) || 0),
        rating: Math.max(0, Math.min(5, Number(p.rating) || 0)),
        imageUrl: p.imageUrl || "",
        productUrl: p.productUrl || "",
        aestheticScore: Math.max(1, Math.min(10, Number(p.aestheticScore) || 5)),
        // Revenue is ALWAYS calculated in code — never from Gemini
        estRevenue: calcRevenue(
            Math.max(0, Number(p.reviewCount) || 0),
            multiplier,
            Math.max(0, Number(p.priceValue) || 0)
        ),
    });

    const tp = hydrateProduct({ ...raw.targetProduct, imageUrl: scrapedImageUrl || raw.targetProduct.imageUrl });

    return {
        targetProduct: tp,
        topList: (raw.topList || []).slice(0, 5).map(hydrateProduct),
        revenueOpportunity: raw.revenueOpportunity || "Est. +30% Revenue Lift",
        revenueOpportunityReason: raw.revenueOpportunityReason || "",
        competitorKillStrategy: raw.competitorKillStrategy || "",
        luxuryTagline: raw.luxuryTagline || "Elevated. Refined.",
        brandingGaps: Array.isArray(raw.brandingGaps) ? raw.brandingGaps : [],
        transformationReasoning: raw.transformationReasoning || "",
        imageGenerationPrompt: raw.imageGenerationPrompt || "",
        instagramCaption: raw.instagramCaption || "",
    };
}

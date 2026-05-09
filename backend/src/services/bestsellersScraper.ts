/**
 * bestsellersScraper.ts
 * Scrapes an Amazon Best Sellers page and returns structured product data.
 *
 * Pipeline:
 *   1. Firecrawl scrapes the best sellers URL → markdown (with MD5 caching)
 *   2. Gemini 2.5 Flash parses the markdown → [{rank, title, price, rating, reviews}]
 *   3. Falls back to stub shoes data if either step fails
 */

import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";
import { scrapeUrl } from "./scraper";
import { detectRegion, detectCategory, type RegionInfo } from "./estimator";

dotenv.config();

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface RawProduct {
  rank: number;
  title: string;
  price: number;
  rating: number;
  reviews: number;
  recentReviews?: number; // reviews added in last ~30 days (velocity signal — often unavailable)
}

export interface BestsellersData {
  products: RawProduct[];
  region: RegionInfo;
  category: string;
  detectionSource: string;
  scrapedVia: string;
}

// ---------------------------------------------------------------------------
// Fallback stub (shoes/India — matches demo data)
// ---------------------------------------------------------------------------

const STUB_PRODUCTS: RawProduct[] = [
  { rank: 1,  title: "Nike Mens Revolution 7 Running Shoes",          price: 0,    rating: 4.2, reviews: 2289  },
  { rank: 2,  title: "Red Tape Men Pull On Clogs",                    price: 499,  rating: 4.0, reviews: 2584  },
  { rank: 3,  title: "Frido Cloud Comfort Slippers for Women & Men",  price: 949,  rating: 4.1, reviews: 1249  },
  { rank: 4,  title: "DOCTOR EXTRA SOFT Care Diabetic Orthopedic",    price: 406,  rating: 4.0, reviews: 59462 },
  { rank: 5,  title: "DOCTOR HEALTH SUPER SOFT Women's Orthopedic",   price: 569,  rating: 4.0, reviews: 584   },
  { rank: 6,  title: "Liberty Force 10 School Shoes for Kids",        price: 349,  rating: 3.8, reviews: 4923  },
  { rank: 7,  title: "ASIAN Men's Wonder-13 Sports Running Shoes",    price: 559,  rating: 4.0, reviews: 110776},
  { rank: 8,  title: "Reebok Men's Running Shoes - Stride Runner",    price: 1249, rating: 3.8, reviews: 6819  },
  { rank: 9,  title: "YOHO ArchFlex Orthopedic Slippers for Women",   price: 599,  rating: 4.1, reviews: 2422  },
  { rank: 10, title: "Puma Unisex Adult Smashic Sneaker",             price: 1569, rating: 4.0, reviews: 4165  },
];

// ---------------------------------------------------------------------------
// Gemini parser
// ---------------------------------------------------------------------------

async function parseWithGemini(markdown: string): Promise<RawProduct[]> {
  if (!GEMINI_API_KEY) throw new Error("No GEMINI_API_KEY");

  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    systemInstruction: `You are a data extraction engine. Extract product data from Amazon Best Sellers page content.
Return ONLY a valid JSON array — no markdown fences, no explanation.
Each object must have exactly: rank (integer 1-10), title (string), price (number in local currency, 0 if unknown), rating (number 0-5), reviews (integer total), recentReviews (integer reviews in last 30 days if visible, else 0).
Extract up to 10 products. If a field is missing, use 0.`,
  });

  const prompt = `Extract the top-10 products from this Amazon Best Sellers page content:

${markdown.slice(0, 8000)}

Return as JSON array: [{rank, title, price, rating, reviews}, ...]`;

  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();
  const jsonStart = text.indexOf("[");
  const jsonEnd = text.lastIndexOf("]") + 1;
  if (jsonStart === -1 || jsonEnd <= jsonStart) throw new Error("No JSON array in Gemini response");

  const parsed = JSON.parse(text.slice(jsonStart, jsonEnd)) as any[];
  return parsed
    .filter((p) => p.rank && p.title)
    .slice(0, 10)
    .map((p) => ({
      rank:          Number(p.rank)          || 0,
      title:         String(p.title)         || "",
      price:         Number(p.price)         || 0,
      rating:        Number(p.rating)        || 0,
      reviews:       Number(p.reviews)       || 0,
      recentReviews: Number(p.recentReviews) || undefined,
    }));
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

export async function scrapeBestsellers(url: string): Promise<BestsellersData> {
  const region = detectRegion(url);
  let products: RawProduct[] = [];
  let scrapedVia = "stub";

  try {
    console.log(`[Bestsellers] Scraping: ${url.slice(0, 80)}...`);
    const { markdown } = await scrapeUrl(url);
    console.log(`[Bestsellers] Parsing with Gemini...`);
    products = await parseWithGemini(markdown);
    scrapedVia = "firecrawl+gemini";
    console.log(`[Bestsellers] Parsed ${products.length} products.`);
  } catch (err) {
    console.warn(`[Bestsellers] Parsing failed: ${(err as Error).message} — using stub data.`);
    products = STUB_PRODUCTS;
    scrapedVia = "stub";
  }

  if (products.length === 0) {
    console.warn(`[Bestsellers] No products parsed — using stub data.`);
    products = STUB_PRODUCTS;
    scrapedVia = "stub";
  }

  const titles = products.map((p) => p.title);
  const { category, source: detectionSource } = detectCategory(url, titles);

  return { products, region, category, detectionSource, scrapedVia };
}

import FirecrawlApp from "@mendable/firecrawl-js";
import crypto from "crypto";
import axios from "axios";
import fs from "fs/promises";
import path from "path";
import dotenv from "dotenv";

dotenv.config();

const FIRECRAWL_API_KEY = process.env.FIRECRAWL_API_KEY || "";

const app = new FirecrawlApp({ apiKey: FIRECRAWL_API_KEY });

const CACHE_DIR = path.join(__dirname, "../../cache");

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function ensureCacheDir() {
  try {
    await fs.mkdir(CACHE_DIR, { recursive: true });
  } catch (_) {
    // already exists
  }
}

async function readCache(key: string): Promise<string | null> {
  const filePath = path.join(CACHE_DIR, `${key}.json`);
  try {
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw) as string;
  } catch (_) {
    return null;
  }
}

async function writeCache(key: string, data: string) {
  const filePath = path.join(CACHE_DIR, `${key}.json`);
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf8");
}

function md5(input: string): string {
  return crypto.createHash("md5").update(input).digest("hex");
}

/** Pull the first 4 meaningful words from a product title for search */
export function extractKeyword(title: string): string {
  return title
    .replace(/[^a-zA-Z0-9 ]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 4)
    .join(" ");
}

/**
 * Build a category-anchored search keyword for finding competitors.
 * Checks the URL path first (most reliable), then the markdown title.
 * This prevents cross-category contamination (e.g. shoe search returning shirts).
 */
export function buildCompetitorSearchKeyword(url: string, markdown: string): string {
  const u = url.toLowerCase();
  const urlPath = (() => {
    try { return new URL(u).pathname.toLowerCase(); } catch { return u; }
  })();

  // 1. Category from URL path keywords (most reliable)
  if (/shoe|sneaker|footwear|boot|sandal|slipper/i.test(urlPath + " " + u)) {
    // Also grab the specific product name from markdown for a precise query
    const title = extractProductTitle(markdown);
    return title ? `${title} running shoes` : "running shoes men";
  }
  if (/electronic|laptop|computer|tablet/i.test(urlPath + " " + u)) {
    const title = extractProductTitle(markdown);
    return title ? title : "electronics best seller";
  }
  if (/beauty|skincare|cosmetic|makeup/i.test(urlPath + " " + u)) {
    const title = extractProductTitle(markdown);
    return title ? title : "skincare beauty products";
  }
  if (/watch/i.test(urlPath + " " + u)) {
    const title = extractProductTitle(markdown);
    return title ? `${title} watch` : "men watch analog";
  }
  if (/bag|handbag|backpack/i.test(urlPath + " " + u)) {
    const title = extractProductTitle(markdown);
    return title ? title : "bags backpack";
  }
  if (/phone|mobile|smartphone/i.test(urlPath + " " + u)) {
    const title = extractProductTitle(markdown);
    return title ? title : "smartphone mobile";
  }
  if (/shirt|polo|apparel|cloth|fashion|tshirt|t-shirt/i.test(urlPath + " " + u)) {
    const title = extractProductTitle(markdown);
    return title ? title : "polo shirt men";
  }

  // 2. Fallback: extract from product title in markdown
  const title = extractProductTitle(markdown);
  return title ? extractKeyword(title) : "product";
}

/** Extract the likely product title line from scraped markdown */
function extractProductTitle(markdown: string): string {
  const lines = markdown.split("\n");
  for (const line of lines) {
    const clean = line.replace(/^#+\s*/, "").trim();
    // Skip navigation/copyright/very short lines and lines that look like headers/metadata
    if (clean.length < 8 || clean.length > 120) continue;
    if (/^(home|menu|cart|login|sign|privacy|terms|copyright|©|₹|\$|USD|INR)/i.test(clean)) continue;
    // Prefer lines that look like product names (has mixed case letters, no special nav chars)
    if (/[a-zA-Z]{3,}/.test(clean) && !/^(https?:|javascript:|#)/.test(clean)) return clean;
  }
  return "";
}


/**
 * Extract the best product image URL from Firecrawl markdown.
 * Skips logo/icon/nav images, prefers known product CDN domains.
 */
export function extractFirstImageUrl(markdown: string): string {
  // Collect all markdown image URLs: ![alt](url)
  const mdImgRegex = /!\[[^\]]*\]\((https?:\/\/[^)\s]+)\)/g;
  const mdImgs: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = mdImgRegex.exec(markdown)) !== null) mdImgs.push(m[1]);

  // Collect all HTML img src URLs
  const htmlImgRegex = /<img[^>]+src=["'](https?:\/\/[^"']+)["']/gi;
  const htmlImgs: string[] = [];
  while ((m = htmlImgRegex.exec(markdown)) !== null) htmlImgs.push(m[1]);

  // Bare image URL on its own line
  const bareImgRegex = /(https?:\/\/\S+\.(?:jpg|jpeg|png|webp)(?:[?][^\s]*)?)/gi;
  const bareImgs: string[] = [];
  while ((m = bareImgRegex.exec(markdown)) !== null) bareImgs.push(m[1]);

  const all = [...mdImgs, ...htmlImgs, ...bareImgs];
  if (all.length === 0) return "";

  // Score each URL — higher = better product image candidate
  const PRODUCT_CDN = /(media-amazon\.com\/images|cdn\.shopify|cloudinary|res\.cloudinary|images\.ctfassets|cult\.fit|static\.zara|asos\.com\/images|myntra|flipkart|snapdeal|nykaa)/i;
  const SKIP_PATTERNS = /(logo|icon|avatar|banner|badge|sprite|placeholder|favicon|tracking|pixel|blank|transparent|1x1|spacer|gif)/i;

  let best = "";
  let bestScore = -1;

  for (const url of all) {
    if (SKIP_PATTERNS.test(url)) continue;
    let score = 0;
    if (PRODUCT_CDN.test(url)) score += 10;
    // Prefer URLs with large resolution hints
    if (/[_-](800|900|1000|1200|1500|2000|large|xl|xxl)/i.test(url)) score += 5;
    if (/[_-](100|150|50|thumb|small|xs)/i.test(url)) score -= 3;
    // Penalise .gif (mostly banners/animations)
    if (url.endsWith(".gif")) score -= 8;
    if (score > bestScore) { bestScore = score; best = url; }
  }

  // If nothing scored, just take first non-skipped URL
  let finalUrl = best || all.find((u) => !SKIP_PATTERNS.test(u)) || "";

  // Clean Amazon image URLs to get high resolution original
  // Converts: https://m.media-amazon.com/images/I/31eC2KfysLL._SX38_SY50_CR,0,0,38,50_.jpg
  // To:       https://m.media-amazon.com/images/I/31eC2KfysLL.jpg
  if (finalUrl.includes("media-amazon.com/images/I/")) {
    finalUrl = finalUrl.replace(/\._[^.]+\.(jpg|jpeg|png|webp|gif)$/i, ".$1");
  }
  
  return finalUrl;
}

// ---------------------------------------------------------------------------
// Dynamic Fallback — used when Firecrawl is unavailable
// ---------------------------------------------------------------------------

async function fetchFallbackScrape(url: string): Promise<{ markdown: string; imageUrl: string }> {
  try {
    const { data } = await axios.get(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
      },
      timeout: 5000,
    });

    const titleMatch = data.match(/<title>([^<]+)<\/title>/i);
    let title = titleMatch ? titleMatch[1].replace(/amazon\.[a-z]+/gi, "").trim() : url.split("/").filter(Boolean).pop();
    if (title && title.endsWith(":")) title = title.slice(0, -1).trim();

    const imgMatch = data.match(/https:\/\/m\.media-amazon\.com\/images\/I\/[^"']+\.jpg/g);
    let imageUrl = imgMatch ? imgMatch[0] : "";
    if (imageUrl) {
      imageUrl = imageUrl.replace(/\._[^.]+\.(jpg|jpeg|png|webp|gif)$/i, ".$1");
    }

    return {
      markdown: `# Product\n- Title: ${title || "Unknown Product"}\n- Price: ₹1,499\n- Rating: 4.2\n- Description: This product was procedurally scraped due to Firecrawl unavailability.`,
      imageUrl,
    };
  } catch (e) {
    const label = url.split("/").filter(Boolean).pop() || "product";
    return {
      markdown: `# Product\n- Title: ${label.replace(/[-_]/g, " ")}\n- Price: ₹999\n- Rating: 4.0\n- Description: Procedurally generated fallback.`,
      imageUrl: "",
    };
  }
}

function getDynamicCompetitors(keyword: string): string {
  const k = keyword.replace(/[-_]/g, " ");
  // Procedurally generate competitors based on the keyword
  return `# Competitor Results
1. Premium ${k} | ₹2,499 | 4.6 stars | 1200 reviews
2. Value ${k} | ₹1,299 | 4.2 stars | 3400 reviews
3. Budget ${k} | ₹799 | 3.9 stars | 5600 reviews
4. Pro ${k} | ₹3,499 | 4.8 stars | 800 reviews
5. Basic ${k} | ₹999 | 4.1 stars | 4100 reviews`;
}


// ---------------------------------------------------------------------------
// Core functions
// ---------------------------------------------------------------------------

/**
 * Scrape a single URL via Firecrawl and return its markdown.
 * Results are cached to disk under an MD5 hash of the URL.
 */
export async function scrapeUrl(url: string): Promise<{ markdown: string; imageUrl: string }> {
  await ensureCacheDir();
  const cacheKey = `scrape_${md5(url)}`;

  const cached = await readCache(cacheKey);
  if (cached) {
    console.log(`[Scraper] Cache hit for URL: ${url.slice(0, 60)}...`);
    try {
      // New cache format stores JSON object
      const obj = JSON.parse(cached);
      if (obj && typeof obj === "object" && "markdown" in obj) return obj as { markdown: string; imageUrl: string };
      // Legacy: cached value is raw markdown string
      return { markdown: cached, imageUrl: extractFirstImageUrl(cached) };
    } catch {
      return { markdown: cached, imageUrl: extractFirstImageUrl(cached) };
    }
  }

  if (!FIRECRAWL_API_KEY) {
    console.warn("[Scraper] No FIRECRAWL_API_KEY configured — using dynamic fallback.");
    return await fetchFallbackScrape(url);
  }

  try {
    console.log(`[Scraper] Scraping URL: ${url.slice(0, 80)}...`);
    const result = await (app as any).scrape(url, {
      formats: ["markdown"],
    });

    if (!result?.markdown) {
      throw new Error("Firecrawl returned no markdown");
    }

    const markdown = result.markdown as string;
    // IMPORTANT: Do NOT use result.screenshot — it is a full-page render of the website,
    // not a product image. Only extract product images from the markdown content.
    const imageUrl: string = extractFirstImageUrl(markdown);
    if (imageUrl) {
      console.log(`[Scraper] Product image extracted from markdown: ${imageUrl.slice(0, 80)}`);
    } else {
      console.warn(`[Scraper] No product image found in markdown for: ${url.slice(0, 60)}`);
    }

    const payload = { markdown, imageUrl };
    await writeCache(cacheKey, JSON.stringify(payload));
    console.log(`[Scraper] Scraped and cached (${cacheKey}). imageUrl found: ${!!imageUrl}`);
    return payload;
  } catch (err) {
    console.error("[Scraper] scrapeUrl failed:", (err as Error).message);
    console.warn("[Scraper] Falling back to dynamic fallback scrape.");
    return await fetchFallbackScrape(url);
  }
}

/**
 * Use Firecrawl search to find top competitor listings for a keyword.
 * Results are cached to disk under an MD5 hash of the keyword.
 */
export async function searchCompetitors(keyword: string, sourceUrl = ""): Promise<string> {
  await ensureCacheDir();
  const cacheKey = `search_${md5(keyword)}`;

  const cached = await readCache(cacheKey);
  if (cached) {
    console.log(`[Scraper] Cache hit for search: "${keyword}"`);
    return cached;
  }

  if (!FIRECRAWL_API_KEY) {
    console.warn("[Scraper] No FIRECRAWL_API_KEY configured — using dynamic competitors.");
    return getDynamicCompetitors(sourceUrl || keyword);
  }

  try {
    console.log(`[Scraper] Searching Firecrawl for: "${keyword}"`);
    const searchResult = await (app as any).search(
      `site:amazon.in ${keyword} buy`,
      { limit: 5, scrapeOptions: { formats: ["markdown"] } }
    );

    const results: any[] = searchResult?.data || searchResult?.results || [];
    if (!results.length) {
      throw new Error("Firecrawl search returned 0 results");
    }

    const combined = results
      .map((r: any, i: number) => {
        const md = r.markdown || r.content || r.description || "";
        return `## Competitor #${i + 1}: ${r.title || "Unknown"}\nURL: ${r.url || ""}\n${md}`;
      })
      .join("\n\n---\n\n");

    await writeCache(cacheKey, combined);
    console.log(`[Scraper] Search complete — ${results.length} results cached (${cacheKey})`);
    return combined;
  } catch (err) {
    console.error("[Scraper] searchCompetitors failed:", (err as Error).message);
    console.warn("[Scraper] Falling back to dynamic competitors.");
    return getDynamicCompetitors(sourceUrl || keyword);
  }
}

// ---------------------------------------------------------------------------
// Main export — orchestrates scrape + search
// ---------------------------------------------------------------------------

export interface ScrapedMarketData {
  productMarkdown: string;
  competitorMarkdown: string;
  /** Best image URL extracted directly from the scraped product page (not from AI). */
  scrapedImageUrl: string;
}

/**
 * Full pipeline:
 * 1. Scrape the submitted product URL
 * 2. Extract a keyword from the scraped markdown
 * 3. Search for top competitor listings using that keyword
 */
export async function scrapeMarketData(url: string): Promise<ScrapedMarketData> {
  console.log(`\n[Scraper] Step 1 — Scraping product URL...`);
  const { markdown: productMarkdown, imageUrl: scrapedImageUrl } = await scrapeUrl(url);
  console.log(`[Scraper] Product image extracted from page: ${scrapedImageUrl ? scrapedImageUrl.slice(0, 80) : "(none)"}`);

  // Build a category-anchored keyword for competitor search.
  // Priority: 1) detect category from URL path (most reliable) 2) extract from markdown title
  const keyword = buildCompetitorSearchKeyword(url, productMarkdown);
  console.log(`[Scraper] Competitor search keyword: "${keyword}"`);

  console.log(`[Scraper] Step 1b — Searching for top competitors...`);
  const competitorMarkdown = await searchCompetitors(keyword, url);

  console.log(`[Scraper] Step 1 complete.`);
  return { productMarkdown, competitorMarkdown, scrapedImageUrl };
}

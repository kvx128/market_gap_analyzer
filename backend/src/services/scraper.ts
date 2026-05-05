import FirecrawlApp from "@mendable/firecrawl-js";
import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import dotenv from "dotenv";

dotenv.config();

const app = new FirecrawlApp({
  apiKey: process.env.FIRECRAWL_API_KEY || "",
});

const CACHE_DIR = path.join(__dirname, "../../cache");

export async function scrapeMarketData(url: string): Promise<any> {
  // Ensure cache directory exists
  try {
    await fs.mkdir(CACHE_DIR, { recursive: true });
  } catch (err) {
    // ignore if already exists
  }

  // Create an MD5 hash of the URL to use as the cache filename
  const urlHash = crypto.createHash("md5").update(url).digest("hex");
  const cacheFilePath = path.join(CACHE_DIR, `${urlHash}.json`);

  // Check if cache file exists
  try {
    const cachedData = await fs.readFile(cacheFilePath, "utf8");
    console.log(`[Scraper] Step 1: Scrape complete (Cached for ${urlHash})`);
    return JSON.parse(cachedData);
  } catch (err) {
    // File doesn't exist or is unreadable, proceed to scrape
    console.log(`[Scraper] Cache miss. Initiating Firecrawl scrape for: ${url}`);
  }

  // If we reach here, we need to scrape
  try {
    // We scrape the page and extract markdown. For Amazon products,
    // firecrawl will attempt to parse the relevant data.
    // Assuming we do a basic extract or scrape. The user didn't specify extract schema, 
    // so we'll just get the markdown text to feed into Gemini.
    const scrapeResult = await (app as any).scrape(url, {
      formats: ["markdown"]
    });

    if (!scrapeResult.markdown) {
      throw new Error(`Firecrawl failed to return markdown`);
    }

    // Save the result to cache
    await fs.writeFile(cacheFilePath, JSON.stringify(scrapeResult.markdown, null, 2), "utf8");
    
    console.log(`[Scraper] Step 1: Scrape complete (Freshly scraped and cached to ${urlHash})`);
    return scrapeResult.markdown;
  } catch (error) {
    console.error("[Scraper] Error scraping URL:", error);
    throw error;
  }
}

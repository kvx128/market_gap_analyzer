import path from "path";
import fs from "fs/promises";
import crypto from "crypto";

// ─── Mocks ────────────────────────────────────────────────────────────────────
// We mock FirecrawlApp so no real HTTP calls are made during unit tests.

const mockScrape = jest.fn();
const mockSearch = jest.fn();

jest.mock("@mendable/firecrawl-js", () => {
  return jest.fn().mockImplementation(() => ({
    scrape: mockScrape,
    search: mockSearch,
  }));
});

// Import AFTER mocks are registered
import {
  scrapeUrl,
  searchCompetitors,
  scrapeMarketData,
  extractKeyword,
} from "../services/scraper";

const CACHE_DIR = path.join(__dirname, "../../cache");

function md5(s: string) {
  return crypto.createHash("md5").update(s).digest("hex");
}

async function deleteCacheFile(key: string) {
  try {
    await fs.unlink(path.join(CACHE_DIR, `${key}.json`));
  } catch (_) {}
}

// ─── extractKeyword ───────────────────────────────────────────────────────────

describe("extractKeyword()", () => {
  it("returns first 4 words, stripping special chars", () => {
    expect(extractKeyword("Allen Solly Men's Polo T-Shirt | Premium")).toBe(
      "Allen Solly Men s"
    );
  });

  it("handles short titles", () => {
    expect(extractKeyword("Polo")).toBe("Polo");
  });
});

// ─── scrapeUrl ────────────────────────────────────────────────────────────────

describe("scrapeUrl()", () => {
  const TEST_URL = "https://www.amazon.in/dp/TEST_SCRAPE_UNIT";
  const cacheKey = `scrape_${md5(TEST_URL)}`;

  beforeEach(async () => {
    await deleteCacheFile(cacheKey);
    mockScrape.mockReset();
    process.env.FIRECRAWL_API_KEY = "test-key";
  });

  afterAll(async () => {
    await deleteCacheFile(cacheKey);
  });

  it("calls Firecrawl and returns markdown on cache miss", async () => {
    mockScrape.mockResolvedValue({ markdown: "# Product Title\nSome description" });

    const result = await scrapeUrl(TEST_URL);
    expect(result.markdown).toContain("Product Title");
    expect(mockScrape).toHaveBeenCalledTimes(1);
  });

  it("reads from cache on second call (no Firecrawl call)", async () => {
    mockScrape.mockResolvedValue({ markdown: "# Cached Product\nDetails here" });

    await scrapeUrl(TEST_URL); // first call — writes cache
    mockScrape.mockClear();
    const result = await scrapeUrl(TEST_URL); // second call — should hit cache

    expect(result.markdown).toContain("Cached Product");
    expect(mockScrape).not.toHaveBeenCalled();
  });

  it("returns stub markdown when Firecrawl throws", async () => {
    mockScrape.mockRejectedValue(new Error("Firecrawl 500"));

    const result = await scrapeUrl(TEST_URL);
    expect(typeof result.markdown).toBe("string");
    expect(result.markdown.length).toBeGreaterThan(10);
    // should NOT throw
  });
});

// ─── searchCompetitors ────────────────────────────────────────────────────────

describe("searchCompetitors()", () => {
  const TEST_KEYWORD = "UNIT_TEST_POLO_XYZ";
  const cacheKey = `search_${md5(TEST_KEYWORD)}`;

  beforeEach(async () => {
    await deleteCacheFile(cacheKey);
    mockSearch.mockReset();
    process.env.FIRECRAWL_API_KEY = "test-key";
  });

  afterAll(async () => {
    await deleteCacheFile(cacheKey);
  });

  it("returns combined markdown from search results", async () => {
    mockSearch.mockResolvedValue({
      data: [
        { title: "Result A", url: "https://a.com", markdown: "## Result A content" },
        { title: "Result B", url: "https://b.com", markdown: "## Result B content" },
      ],
    });

    const result = await searchCompetitors(TEST_KEYWORD);
    expect(result).toContain("Result A content");
    expect(result).toContain("Result B content");
    expect(mockSearch).toHaveBeenCalledTimes(1);
  });

  it("reads from cache on second call", async () => {
    mockSearch.mockResolvedValue({
      data: [{ title: "Cached Competitor", url: "https://x.com", markdown: "## cached" }],
    });

    await searchCompetitors(TEST_KEYWORD);
    mockSearch.mockClear();
    const result = await searchCompetitors(TEST_KEYWORD);

    expect(result).toContain("cached");
    expect(mockSearch).not.toHaveBeenCalled();
  });

  it("returns stub markdown when Firecrawl search throws", async () => {
    mockSearch.mockRejectedValue(new Error("Search failed"));
    const result = await searchCompetitors(TEST_KEYWORD);
    expect(typeof result).toBe("string");
    expect(result.length).toBeGreaterThan(10);
  });

  it("returns stub when no results returned", async () => {
    mockSearch.mockResolvedValue({ data: [] });
    const result = await searchCompetitors(TEST_KEYWORD);
    expect(typeof result).toBe("string");
  });
});

// ─── scrapeMarketData ─────────────────────────────────────────────────────────

describe("scrapeMarketData()", () => {
  beforeEach(() => {
    mockScrape.mockReset();
    mockSearch.mockReset();
    process.env.FIRECRAWL_API_KEY = "test-key";

    mockScrape.mockResolvedValue({ markdown: "# Polo Shirt\nGreat product" });
    mockSearch.mockResolvedValue({
      data: [{ title: "Comp A", url: "https://a.com", markdown: "# Competitor A" }],
    });
  });

  it("returns { productMarkdown, competitorMarkdown } shape", async () => {
    const result = await scrapeMarketData("https://www.amazon.in/dp/TESTFLOW");
    expect(result).toHaveProperty("productMarkdown");
    expect(result).toHaveProperty("competitorMarkdown");
    expect(typeof result.productMarkdown).toBe("string");
    expect(typeof result.competitorMarkdown).toBe("string");
  });
});

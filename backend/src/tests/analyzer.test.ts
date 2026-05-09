// ─── Mocks ────────────────────────────────────────────────────────────────────

const mockGenerateContent = jest.fn();

jest.mock("@google/generative-ai", () => ({
  GoogleGenerativeAI: jest.fn().mockImplementation(() => ({
    getGenerativeModel: jest.fn().mockReturnValue({
      generateContent: mockGenerateContent,
    }),
  })),
}));

import { analyzeMarketData } from "../services/analyzer";
import type { ScrapedMarketData } from "../services/scraper";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const VALID_SCRAPED: ScrapedMarketData = {
  productMarkdown: "# Polo Shirt\nPrice: ₹899\nRating: 4.2 (1200 reviews)",
  competitorMarkdown:
    "## Comp A\n₹799 | 980 reviews\n## Comp B\n₹1,299 | 750 reviews\n## Comp C\n₹1,499 | 2200 reviews\n## Comp D\n₹4,995 | 3100 reviews\n## Comp E\n₹899 | 500 reviews",
  scrapedImageUrl: "",
};


function makeGeminiResponse(overrides: Partial<Record<string, unknown>> = {}) {
  const base = {
    targetProduct: {
      title: "Test Polo",
      price: "₹899",
      estRevenue: "₹2,24,750/mo",
      imageUrl: "",
      aestheticScore: 3,
    },
    topList: [
      { title: "A", price: "₹799", estRevenue: "₹1,79,775", imageUrl: "", aestheticScore: 5 },
      { title: "B", price: "₹1,299", estRevenue: "₹5,84,550", imageUrl: "", aestheticScore: 6 },
      { title: "C", price: "₹1,499", estRevenue: "₹8,24,450", imageUrl: "", aestheticScore: 7 },
      { title: "D", price: "₹4,995", estRevenue: "₹12,48,750", imageUrl: "", aestheticScore: 8 },
      { title: "E", price: "₹3,499", estRevenue: "₹9,18,825", imageUrl: "", aestheticScore: 8 },
    ],
    revenueOpportunity: "Est. +34% Revenue Lift",
    competitorKillStrategy: "Use superior photography to undercut Lacoste on value.",
    luxuryTagline: "Refined. Effortless. Yours.",
    ...overrides,
  };
  return {
    response: { text: () => JSON.stringify(base) },
  };
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("analyzeMarketData()", () => {
  beforeEach(() => {
    mockGenerateContent.mockReset();
    process.env.GEMINI_API_KEY = "test-key";
  });

  it("returns a valid AnalysisResult on happy path", async () => {
    mockGenerateContent.mockResolvedValue(makeGeminiResponse());

    const result = await analyzeMarketData(VALID_SCRAPED);

    expect(result).toHaveProperty("targetProduct");
    expect(result).toHaveProperty("topList");
    expect(result).toHaveProperty("revenueOpportunity");
    expect(result).toHaveProperty("competitorKillStrategy");
    expect(result).toHaveProperty("luxuryTagline");
  });

  it("topList has at least 1 item", async () => {
    mockGenerateContent.mockResolvedValue(makeGeminiResponse());
    const result = await analyzeMarketData(VALID_SCRAPED);
    expect(Array.isArray(result.topList)).toBe(true);
    expect(result.topList.length).toBeGreaterThan(0);
  });

  it("all topList items have aestheticScore between 1 and 10", async () => {
    mockGenerateContent.mockResolvedValue(makeGeminiResponse());
    const result = await analyzeMarketData(VALID_SCRAPED);
    for (const p of result.topList) {
      expect(p.aestheticScore).toBeGreaterThanOrEqual(1);
      expect(p.aestheticScore).toBeLessThanOrEqual(10);
    }
  });

  it("targetProduct.aestheticScore is clamped to 1–10", async () => {
    mockGenerateContent.mockResolvedValue(
      makeGeminiResponse({ targetProduct: { title: "X", price: "₹1", estRevenue: "₹1", imageUrl: "", aestheticScore: 999 } })
    );
    const result = await analyzeMarketData(VALID_SCRAPED);
    expect(result.targetProduct.aestheticScore).toBeLessThanOrEqual(10);
  });

  it("revenueOpportunity contains a % symbol", async () => {
    mockGenerateContent.mockResolvedValue(makeGeminiResponse());
    const result = await analyzeMarketData(VALID_SCRAPED);
    expect(result.revenueOpportunity).toContain("%");
  });

  it("accepts a plain string (legacy support)", async () => {
    mockGenerateContent.mockResolvedValue(makeGeminiResponse());
    const result = await analyzeMarketData("plain markdown string" as any);
    expect(result).toHaveProperty("targetProduct");
  });

  it("returns fallback result when Gemini throws", async () => {
    mockGenerateContent.mockRejectedValue(new Error("Quota exceeded"));
    const result = await analyzeMarketData(VALID_SCRAPED);
    // Should NOT throw, should return stub
    expect(result).toHaveProperty("targetProduct");
    expect(result.topList.length).toBeGreaterThan(0);
  });

  it("returns fallback result when Gemini returns invalid JSON", async () => {
    mockGenerateContent.mockResolvedValue({ response: { text: () => "not json {{" } });
    const result = await analyzeMarketData(VALID_SCRAPED);
    expect(result).toHaveProperty("targetProduct");
  });
});

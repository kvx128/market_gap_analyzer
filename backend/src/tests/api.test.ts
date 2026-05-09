/**
 * Integration tests for POST /api/analyze
 * Uses supertest to hit the Express app directly — no network required.
 * All upstream services (Firecrawl, Gemini) are mocked.
 */

// ─── Mocks (must be before imports) ──────────────────────────────────────────

const mockScrape = jest.fn();
const mockSearch = jest.fn();
const mockGenerateContent = jest.fn();

jest.mock("@mendable/firecrawl-js", () =>
  jest.fn().mockImplementation(() => ({ scrape: mockScrape, search: mockSearch }))
);

jest.mock("@google/generative-ai", () => ({
  GoogleGenerativeAI: jest.fn().mockImplementation(() => ({
    getGenerativeModel: jest.fn().mockReturnValue({
      generateContent: mockGenerateContent,
    }),
  })),
}));

import request from "supertest";
import { app } from "../index";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function mockScraperSuccess() {
  mockScrape.mockResolvedValue({ markdown: "# Test Polo\nPrice: ₹899\nRating: 4.2 (1000 reviews)" });
  mockSearch.mockResolvedValue({
    data: [
      { title: "Comp A", url: "https://a.com", markdown: "₹799 | 900 reviews" },
      { title: "Comp B", url: "https://b.com", markdown: "₹1299 | 750 reviews" },
      { title: "Comp C", url: "https://c.com", markdown: "₹1499 | 2200 reviews" },
      { title: "Comp D", url: "https://d.com", markdown: "₹4995 | 3100 reviews" },
      { title: "Comp E", url: "https://e.com", markdown: "₹3499 | 1500 reviews" },
    ],
  });
}

function mockAnalyzerSuccess() {
  mockGenerateContent
    // First call = analyzer
    .mockResolvedValueOnce({
      response: {
        text: () =>
          JSON.stringify({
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
            competitorKillStrategy: "Exploit Lacoste's gap.",
            luxuryTagline: "Refined. Effortless.",
          }),
      },
    })
    // Second call = generator (image gen)
    .mockResolvedValueOnce({
      response: {
        candidates: [
          {
            content: {
              parts: [
                {
                  inlineData: {
                    mimeType: "image/png",
                    data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwADhgGAWjR9awAAAABJRU5ErkJggg==",
                  },
                },
              ],
            },
          },
        ],
      },
    });
}

// ─── GET /api/health ──────────────────────────────────────────────────────────

describe("GET /api/health", () => {
  it("returns 200 with status ok", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.timestamp).toBeDefined();
  });
});

// ─── POST /api/analyze — Demo Mode ───────────────────────────────────────────

describe("POST /api/analyze — demo: true", () => {
  it("returns 200 with full DEMO_RESPONSE shape", async () => {
    const res = await request(app)
      .post("/api/analyze")
      .send({ demo: true });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("topCompetitors");
    expect(res.body).toHaveProperty("targetProduct");
    expect(res.body).toHaveProperty("luxuryRenderUrl");
    expect(res.body).toHaveProperty("revenueOpportunity");
    expect(res.body).toHaveProperty("competitorKillStrategy");
    expect(res.body).toHaveProperty("luxuryTagline");
  });

  it("demo topCompetitors has at least 5 items", async () => {
    const res = await request(app).post("/api/analyze").send({ demo: true });
    expect(res.body.topCompetitors.length).toBeGreaterThanOrEqual(5);
  });

  it("demo topCompetitors each have aestheticScore", async () => {
    const res = await request(app).post("/api/analyze").send({ demo: true });
    for (const p of res.body.topCompetitors) {
      expect(p).toHaveProperty("aestheticScore");
      expect(typeof p.aestheticScore).toBe("number");
    }
  });

  it("does NOT call Firecrawl or Gemini in demo mode", async () => {
    mockScrape.mockClear();
    mockGenerateContent.mockClear();
    await request(app).post("/api/analyze").send({ demo: true });
    expect(mockScrape).not.toHaveBeenCalled();
    expect(mockGenerateContent).not.toHaveBeenCalled();
  });
});

// ─── POST /api/analyze — Validation ──────────────────────────────────────────

describe("POST /api/analyze — input validation", () => {
  it("returns 400 when url is missing", async () => {
    const res = await request(app).post("/api/analyze").send({});
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
  });

  it("returns 400 when url is empty string", async () => {
    const res = await request(app).post("/api/analyze").send({ url: "" });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
  });

  it("returns 400 when url is not a string", async () => {
    const res = await request(app).post("/api/analyze").send({ url: 12345 });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
  });
});

// ─── POST /api/analyze — Full Pipeline ───────────────────────────────────────

describe("POST /api/analyze — full pipeline", () => {
  beforeEach(() => {
    mockScrape.mockReset();
    mockSearch.mockReset();
    mockGenerateContent.mockReset();
    process.env.FIRECRAWL_API_KEY = "test-key";
    process.env.GEMINI_API_KEY = "test-key";
  });

  it("returns 200 with all required fields on success", async () => {
    mockScraperSuccess();
    mockAnalyzerSuccess();

    const res = await request(app)
      .post("/api/analyze")
      .send({ url: "https://www.amazon.in/dp/B0TEST123" });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("topCompetitors");
    expect(res.body).toHaveProperty("targetProduct");
    expect(res.body).toHaveProperty("luxuryRenderUrl");
    expect(res.body).toHaveProperty("revenueOpportunity");
    expect(res.body).toHaveProperty("competitorKillStrategy");
    expect(res.body).toHaveProperty("luxuryTagline");
  });

  it("luxuryRenderUrl is a non-empty string", async () => {
    mockScraperSuccess();
    mockAnalyzerSuccess();

    const res = await request(app)
      .post("/api/analyze")
      .send({ url: "https://www.amazon.in/dp/B0TEST456" });

    expect(typeof res.body.luxuryRenderUrl).toBe("string");
    expect(res.body.luxuryRenderUrl.length).toBeGreaterThan(0);
  });

  it("falls back gracefully when both Firecrawl and Gemini fail", async () => {
    mockScrape.mockRejectedValue(new Error("Firecrawl down"));
    mockSearch.mockRejectedValue(new Error("Firecrawl search down"));
    mockGenerateContent.mockRejectedValue(new Error("Gemini down"));

    const res = await request(app)
      .post("/api/analyze")
      .send({ url: "https://www.amazon.in/dp/B0FAILTEST" });

    // Should return 200 with fallback data, NOT 500
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("targetProduct");
    expect(res.body).toHaveProperty("topCompetitors");
  });
});

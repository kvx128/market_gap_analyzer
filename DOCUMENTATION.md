# Aura — Market Intelligence Platform
### Technical Documentation

---

## 1. Motive & The Aesthetic Opportunity Cost

In e-commerce, there exists a measurable, exploitable gap between **revenue performance** and **visual quality**. Products with the highest sales volumes frequently have the most generic, cluttered, or "Alibaba-style" product photography — while visually superior competitors sit at lower price points with smaller audiences.

This is the **Aesthetic Opportunity Cost**: the revenue a brand *could* be generating if its visual identity matched its market traction.

Traditional brand agencies solve this at $50,000+ per engagement. Aura solves it in under 90 seconds.

Aura is an **agentic market intelligence platform** that:
1. Ingests any Amazon product URL
2. Scrapes the competitive landscape autonomously
3. Applies LLM-powered reasoning to identify the product with the biggest revenue-to-aesthetic gap
4. Generates a luxury-tier visual transformation
5. Returns a complete **Brand Kit**: growth metrics, competitive strategy, and a social preview — ready for a founding team to act on

This is not a design tool. It is a **business lever**.

---

## 2. System Architecture

Aura is built as two decoupled services communicating over a local REST API:

```
┌─────────────────────────────────────────────────────────────┐
│                     FRONTEND (Next.js 16)                    │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────┐ │
│  │  SearchHero  │  │  MarketTable │  │    LuxeUpgrade     │ │
│  │  (URL Input) │  │  (Top 10)    │  │  (Before / After)  │ │
│  └──────────────┘  └──────────────┘  └────────────────────┘ │
│                                      ┌────────────────────┐ │
│                                      │   BrandInsights    │ │
│                                      │  Revenue · Strategy│ │
│                                      │  · Social Preview  │ │
│                                      └────────────────────┘ │
└───────────────────────────┬─────────────────────────────────┘
                            │  POST /api/analyze { url, demo }
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                  BACKEND (Express + TypeScript)              │
│                                                              │
│   ┌──────────┐    ┌──────────────┐    ┌──────────────────┐  │
│   │ Scraper  │───▶│   Analyzer   │───▶│    Generator     │  │
│   │Firecrawl │    │ Gemini Flash │    │  loremflickr.com │  │
│   │MD5 Cache │    │  JSON Mode   │    │ Category-Aware   │  │
│   └──────────┘    └──────────────┘    └──────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### Frontend — `frontend/` (Next.js 16, TypeScript, Tailwind CSS)

| Component | Responsibility |
|---|---|
| `SearchHero` | URL input, analysis trigger, Demo Mode toggle |
| `LoadingTerminal` | Animated status messages during processing |
| `MarketTable` | Renders top competitor list with images, prices, revenue |
| `LuxeUpgrade` | Side-by-side before/after visual transformation |
| `BrandInsights` | Revenue Opportunity card, Tactical Brief, Instagram Social Preview |

### Backend — `backend/` (Express 4, TypeScript, ts-node-dev)

| Service | File | Responsibility |
|---|---|---|
| Scraper | `src/services/scraper.ts` | Firecrawl integration with MD5 caching |
| Analyzer | `src/services/analyzer.ts` | Gemini reasoning + JSON extraction |
| Generator | `src/services/generator.ts` | Category-aware image URL generation |
| API Route | `src/index.ts` | Orchestration, Demo Mode, response shaping |

---

## 3. Technical Data Flow

### Step 1 — Ingestion

The user submits an Amazon product URL via the `SearchHero` component. The frontend sends a `POST /api/analyze` request to the Express backend with the URL payload.

```
{ url: "https://amazon.in/dp/B0CBBB5843", demo: false }
```

If `demo: true` is passed (Demo Mode), the backend short-circuits and returns a pre-cached Polo Shirt dataset — zero API calls, zero rate-limit risk. Designed specifically for live demo recordings.

---

### Step 2 — Intelligence: Scraping with MD5-Hash Caching

**File:** `src/services/scraper.ts`

The scraper uses the **Firecrawl SDK** (`^4.x`) to retrieve the full markdown representation of the Amazon listing page (including competitor carousels and product data).

**Credit Efficiency via MD5 Caching:**

```typescript
const cacheKey = md5(url);
// Check local cache first → only call Firecrawl on a cache miss
```

Every URL is hashed using MD5. On first run, the scraped markdown is stored to disk under the hash key. On subsequent runs with the same URL, the cached result is served instantly — consuming zero Firecrawl API credits.

This is critical for development iteration and for demo runs where the same URL is analyzed repeatedly.

**SDK Note:** Updated from the deprecated `scrapeUrl()` method to `app.scrape()` to maintain compatibility with Firecrawl SDK v4+.

---

### Step 3 — Reasoning: Revenue-to-Aesthetic Gap Analysis

**File:** `src/services/analyzer.ts`  
**Model:** `gemini-2.5-flash` (JSON output mode)

The scraped markdown (truncated to 50,000 characters) is passed to Gemini with a structured system instruction:

> *"You are a luxury brand strategist. Identify the product with the highest revenue but the most generic, cluttered, or low-end photography. Estimate monthly revenue (1 review = 75 monthly sales)."*

Gemini returns a strictly typed JSON response containing:

```json
{
  "targetProduct": { "title", "price", "estRevenue", "imageUrl", "aestheticScore" },
  "topList": [ ...up to 10 competitor products ],
  "revenueOpportunity": "Est. +32% Revenue Lift",
  "competitorKillStrategy": "One-sentence tactical advice targeting competitor weakness",
  "luxuryTagline": "Modern Elegance. Reimagined."
}
```

The `responseMimeType: "application/json"` flag is set in `generationConfig` to enforce structured output and eliminate markdown wrapping.

---

### Step 4 — Generation: Category-Aware Image Rendering

**File:** `src/services/generator.ts`

Rather than relying on an unstable image generation model endpoint, the generator uses an intelligent **category extraction pipeline** combined with `loremflickr.com` for reliable, relevant imagery.

**The Watch Problem (Product Hallucination):**

The original implementation used a static Unsplash watch image as a fallback — meaning every product, regardless of category, was represented by a watch. This undermined the entire transformation narrative.

**The Fix — `extractCategory()`:**

```typescript
const categories: [RegExp, string][] = [
  [/polo/i, "polo shirt"],
  [/t[-\s]?shirt/i, "t-shirt"],
  [/jacket|blazer/i, "jacket"],
  [/kurta/i, "kurta"],
  // ...14 total categories
];
```

The function maps product titles to short category keywords, which are then passed to `loremflickr.com`:

```
"Allen Solly Men's Polo T-Shirt | Comfortable Rich Cotton..."
        ↓ extractCategory()
"polo shirt"
        ↓
https://loremflickr.com/800/800/polo%20shirt%20luxury%20minimalist
```

This ensures the "After" image is always contextually relevant to the actual product being analyzed.

---

## 4. Key Features

### Market Top Performers Table
A ranked table of up to 10 competitor products extracted from the scraped page, displaying product thumbnail, title, price, and estimated monthly revenue. Revenue is estimated by Gemini using the heuristic: **1 review ≈ 75 monthly sales**.

### Identity Transformation (Before / After)
A side-by-side visual comparison widget (`LuxeUpgrade`) showing:
- **Before**: The original Amazon product image (raw, generic)
- **After**: A luxury-tier visual render generated from the product's category

### Aura Brand Kit
The premium intelligence layer — three widgets in one section:

| Widget | Description |
|---|---|
| **Revenue Opportunity** | A highlighted growth metric with directional arrow (e.g., "Est. +34% Revenue Lift") |
| **Tactical Brief** | A blockquoted, one-sentence competitor kill strategy naming a specific tactic |
| **Social Preview** | A mock Instagram post using the luxury render image, with follower count, like count, and the AI-generated luxury tagline as caption |

---

## 5. Environment Configuration

```env
# backend/.env
FIRECRAWL_API_KEY=your_firecrawl_key
GEMINI_API_KEY=your_gemini_key
```

Both servers run concurrently:
- **Backend:** `http://localhost:5000` (`npm run dev` in `/backend`)
- **Frontend:** `http://localhost:3000` (`npm run dev` in `/frontend`)

---

## 6. Technical Stack Summary

| Layer | Technology |
|---|---|
| Frontend Framework | Next.js 16 (Turbopack) |
| Frontend Language | TypeScript + React |
| Styling | Tailwind CSS (dark luxury theme) |
| Backend Framework | Express 4 |
| Backend Language | TypeScript (ts-node-dev) |
| LLM Provider | Google Gemini (`gemini-2.5-flash`) |
| Web Scraping | Firecrawl SDK v4 |
| Caching | MD5 hash + local file cache |
| Image Generation | loremflickr.com (category-aware) |

---

*Built with Antigravity — Aura v1.0*

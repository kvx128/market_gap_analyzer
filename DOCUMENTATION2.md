# Aura — TAM Estimation Technical Architecture
### Technical Deep Dive into the `/market` Intelligence Pipeline

---

## 1. Overview
The Aura TAM Engine (`src/services/estimator.ts`) is a production-grade revenue forecasting system. It transforms a sample of top-N BSR (Best Seller Rank) data into a full-market financial model.

## 2. The 4-Layer Estimation Stack

### Layer 1: Hybrid Product Revenue Model
Every product is analyzed using a weighted blend of signals:
*   **Rank-Based (60%)**: Uses `CATEGORY_BSR_ANCHORS`. Different categories have different "depths" (e.g., Grocery #1 = 8000 units/day; Books #1 = 800 units/day).
*   **Review-Based (40%)**: Uses `CATEGORY_REVIEW_MULTS`. Calibrated multipliers (30x–150x) based on engagement friction.
*   **Velocity Bonus**: If "Recent Reviews" data is available, it is weighted at 40% to account for trending momentum.

### Layer 2: Algebraic Category TAM (Shifted Zipf Fit)
To estimate the long-tail of Amazon (ranks 11 to 5,000), Aura fits a **Shifted Zipf Power-Law Curve**:
```
S(r) = C × (r + 0.5)^(−β)
```
*   **β (Beta)**: The "steepness" of the market decay. Automatically fitted via log-log OLS regression.
*   **C (Anchor)**: Back-calculated so the model's top-10 exactly matches the observed top-10 revenue.
*   **Ceiling**: The model integrates revenue until predicted sales fall below 0.1% of rank-1 sales.

### Layer 3: Channel-Mix Scaling
Amazon is only a portion of the market. Aura uses category-specific priors (`CHANNEL_MIX`) to scale the Amazon TAM to a **Total Market TAM**:
*   *Online Share*: Includes other marketplaces (Flipkart, Myntra, etc.).
*   *Offline Share*: Factors in brick-and-mortar retail penetration per category.

### Layer 4: Demographic Guardrail (Macro-Triangulation)
The final result is stress-tested against regional macro data:
*   **Source**: `REGION_DEMOG` (Urban Households, Total E-com Volume).
*   **Logic**: Checks if the BSR-derived TAM exceeds the total category e-commerce share for that region.
*   **Status**: Flags results as `conservative`, `within_bounds`, or `exceeds_ceiling`.

## 3. Data Pipeline & Scraper Orchestration

### Scraper Flow (`bestsellersScraper.ts`)
1.  **Ingestion**: Firecrawl fetches the BSR page markdown.
2.  **Parsing**: Gemini 2.5 Flash extracts structured JSON: `[{rank, title, price, rating, reviews}]`.
3.  **Deduplication**: Ranks are normalized and capped at the top 10.
4.  **Curation**: If scraping fails, the system provides an "Always-Up" stub for demo stability.

### Region Auto-Detection
The `detectRegion(url)` function uses regex mapping to identify the marketplace:
*   Maps domain TLDs (e.g., `.co.uk`, `.com.br`) to specific currency symbols, flags, and macro-economic coefficients.
*   Handles complex TLDs like `.com.mx` before simple ones like `.com`.

## 4. Technical File Mapping

| File | Purpose |
|---|---|
| `bestsellersScraper.ts` | Orchestrates Firecrawl + Gemini parsing for BSR pages. |
| `estimator.ts` | The core engine: Zipf fitting, Hybrid models, and Demographic guardrails. |
| `scraper.ts` | Shared base for high-fidelity markdown scraping. |
| `analyzer.ts` | (Secondary) Strategic analysis of aesthetic and competitor gaps. |

## 5. Mathematical Constraints
*   **β (Beta) Range**: Clamped to `[0.4, 1.8]` to prevent unstable fits on noisy data.
*   **Integration Ceiling**: Capped at 5,000 ranks to ensure computational efficiency.
*   **Conversion Rates**: Review-to-sale multipliers are category-adaptive (e.g., Grocery requires 125x; Electronics requires 40x).

---

*Built with Antigravity — The Aura Market Intelligence Engine*

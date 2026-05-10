# Aura — Amazon Market Size Estimator (TAM Engine)
### Reverse-Engineer Category Dominance in Seconds

The Market Size Estimator is Aura's deep-intelligence layer. It allows you to paste any Amazon Best Sellers URL and instantly receive a statistically rigorous estimate of the Total Addressable Market (TAM) for that category.

---

## 🚀 Key Features

*   **Autonomous Category Scoping**: Automatically detects the category, region, and currency from the URL (supports 11+ global marketplaces).
*   **Three-Layer Revenue Modeling**:
    1.  **Observed Layer**: Direct revenue from the top-10 best sellers.
    2.  **Extrapolated Layer (Zipf)**: Uses a shifted power-law curve to estimate the entire Amazon category revenue (up to 5,000 ranks).
    3.  **Total Market Layer**: Scales Amazon figures to include D2C, offline retail, and other platforms (Flipkart, Myntra, etc.) using category-specific priors.
*   **Demographic Guardrails**: Cross-checks AI/Rank estimates against macro-economic data (Urban Households, Online Penetration, and GDP).
*   **Engagement Velocity**: Factors in "Recent Reviews" to detect trending products before they hit the #1 rank.

---

## 🛠 How it Works

1.  **Input**: Paste a BSR URL (e.g., `https://www.amazon.in/gp/bestsellers/shoes`).
2.  **Scrape**: Aura uses Firecrawl + Gemini 2.5 Flash to extract the top-10 products with precision.
3.  **Analyze**: The **TAM Engine** runs a 4-layer estimation model:
    *   **Rank-Based**: Category-specific BSR curves.
    *   **Review-Based**: Category-specific review multipliers (30x–150x).
    *   **Algebraic (Zipf)**: Power-law curve fitting to find the "Market Tail."
    *   **Macro-Check**: Comparing results against regional e-commerce benchmarks.
4.  **Visualize**: View the breakdown in the `/market` dashboard.

---

## 🌍 Supported Marketplaces

Aura automatically switches currency and macro-economic priors for:
🇮🇳 India (`.in`) | 🇺🇸 USA (`.com`) | 🇬🇧 UK (`.co.uk`) | 🇩🇪 Germany (`.de`) | 🇫🇷 France (`.fr`) | 🇦🇪 UAE (`.ae`) | 🇧🇷 Brazil (`.com.br`) | 🇦🇺 Australia (`.com.au`) | 🇲🇽 Mexico (`.com.mx`) | 🇸🇬 Singapore (`.sg`) | 🇨🇦 Canada (`.ca`)

---

## 📈 Accuracy Note
Estimates are **directional (±30–50%)**. This engine is designed for:
*   Startup opportunity sizing
*   FBA niche research
*   Investor market validation
*   Competitive landscape benchmarking

*Built with Antigravity — The Production-Grade TAM Pipeline*

# 🌌 Aura: The Luxury Brand Intelligence Platform

**Turn generic e-commerce listings into high-converting luxury brands with agentic AI.**

Aura is a production-grade market intelligence tool designed for brand strategists and e-commerce founders. It identifies the "Aesthetic Opportunity Cost" in any market segment and provides the tactical, quantifiable, and visual roadmap to close that gap.

---

## ✨ What Aura Does

Aura transforms the complex process of brand strategy and product photography into a 90-second automated workflow. By inputting a single Amazon product URL, Aura:

1.  **Ingests Data**: Autonomously scrapes the product listing and its top 5 trending competitors.
2.  **Quantifies Opportunity**: Calculates estimated monthly revenue using a proprietary formula (Review Count × 75 × Price) to prove the market demand.
3.  **Identifies Gaps**: Pinpoints specific visual and branding weaknesses that are currently limiting conversion.
4.  **Luxury Rebrand**: Performs a faithful "identity-preserving" visual transformation of the original product—maintaining the product design while upgrading the photography to editorial studio standards.
5.  **Generates Brand Kit**: Delivers a tactical "Kill Strategy," a luxury tagline, and an export-ready social media campaign.

---

## 🚀 Key Features

### 📊 Quantifiable Market Intelligence
Stop guessing. Aura provides a detailed competitor table including:
*   **Live Ratings & Reviews**: Real-time social proof metrics.
*   **Dynamic Revenue Calculation**: Code-driven estimates using a proprietary `reviewMultiplier` (default 65-75) passed from Gemini Flash.
*   **Aesthetic Scoring**: A relative 1–10 ranking of visual quality vs. market performance.

### 🖼️ Identity-Preserving Luxury Rendering
Powered by Vertex AI (Gemini 2.5 Flash Image), Aura's rendering engine doesn't just generate a random image. It performs a high-fidelity "Identity-Preserving" re-photography:
*   **High-Res Anchoring**: Automatically strips Amazon URL modifiers to retrieve original, high-resolution source imagery.
*   **Image-to-Image Pipeline**: Uses the original product as a structural anchor while applying editorial-grade studio lighting and minimalist backgrounds.
*   **Category Awareness**: Zero hallucinations. The model maintains the exact product geometry while upgrading the aesthetic context.

### 🧠 Strategic Reasoning Engine
Go beyond "it looks better." Aura provides:
*   **Branding Gaps**: Bulleted insights into why the current listing is failing (e.g., "Cluttered background signals mass-market quality").
*   **Transformation Reasoning**: Strategic logic explaining how the new visual identity captures higher-intent shoppers.
*   **Competitor Kill Strategy**: A tactical brief on how to exploit gaps in the market leaders' positioning.

### 📸 Instagram Export Workflow
Move from insight to action instantly.
*   **One-Click Download**: Save your high-fidelity luxury render.
*   **AI Social Captions**: Automatically generated, ready-to-post Instagram captions with emojis and targeted hashtags.
*   **Social Preview & Copy**: Interactive preview with "Copy to Clipboard" functionality for immediate posting.

---

## 🎯 Ideal Customer Profile

Aura is built for those who value **Visual Excellence** as a **Revenue Multiplier**:

*   **DTC Founders**: Transition your brand from "functional" to "desirable" to increase AOV and LTV.
*   **Brand Strategists**: Use quantifiable data and high-fidelity mockups to pitch massive branding overhauls in minutes, not weeks.
*   **E-commerce Agencies**: Provide instant, "wow-factor" audits for potential clients.
*   **Performance Marketers**: Generate premium creative assets that maintain product integrity while lowering CPA.

---

## 🛠️ Technical Stack

*   **Frontend**: Next.js 16 (Turbopack), Tailwind CSS v3 (Custom Glassmorphism), Lucide Icons.
*   **Backend**: Node.js, TypeScript, Express.
*   **Intelligence (Vertex AI)**: 
    *   **Text & Strategy**: `gemini-2.5-flash` (Market analysis & prompt engineering).
    *   **Visual Generation**: `gemini-2.5-flash-image` (High-fidelity re-photography).
*   **Infrastructure**: Direct Vertex AI REST integration (Axios) to bypass SDK service restrictions.
*   **Data Acquisition**: Firecrawl (Automated Web Scraping & Competitive Search).
*   **Testing**: Jest + ts-jest suite (40+ production-grade test cases).

---

## 🚦 Getting Started

### 1. Environment Setup
Create a `.env` file in the `backend` directory:
```env
GEMINI_API_KEY=your_gemini_key
FIRECRAWL_API_KEY=your_firecrawl_key
PORT=5000
```

### 2. Installation
```bash
# Install Backend Dependencies
cd backend
npm install

# Install Frontend Dependencies
cd ../frontend
npm install
```

### 3. Run Development
```bash
# Start Backend (from /backend)
npm run dev

# Start Frontend (from /frontend)
npm run dev
```

Visit `http://localhost:3000` to enter the Aura experience.

---

## 🛡️ License
Proprietary — Built for Advanced Agentic Coding Demonstration.

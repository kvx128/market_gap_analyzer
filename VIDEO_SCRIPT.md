# Aura — Video Script
### 3-Minute Submission Video | ~180 Seconds

---

> **Production Notes:**
> - Record in a quiet space with good lighting. Face the camera when speaking; switch to screen share for the demo.
> - Keep the Aura frontend open at `localhost:3000` with Demo Mode toggled ON before recording.
> - Use a mic if possible. Confidence matters more than perfection.

---

## 🎬 SEGMENT 1 — The Intro `[0:00 – 0:30]`

*(Face camera. Calm, direct tone. Don't rush.)*

---

**"Hi. My name is [Your Name], a [Year] student at BITS Pilani with a CGPA of [X.X].**

**Outside of academics, I've been building at the intersection of AI and commerce. Most recently, I reached [Kaggle Rank / Achievement] in competitive ML — and before this hackathon, I was working on VestingScale, a [brief one-line description].**

**But the project I'm showing you today is different. It's not just an AI wrapper. It's a business intelligence engine for founders who don't have $50,000 for a brand agency.**

**This is Aura."**

---

## 🎬 SEGMENT 2 — The Problem `[0:30 – 1:00]`

*(Switch to screen. Open a generic, high-selling Amazon listing. XYXX Polo or similar.)*

---

**"Look at this product."**

*(Point to the listing on screen.)*

**"₹899. 3,000+ reviews. Enormous revenue. And this is the photo they're selling it with."**

*(Pause for effect. Let the image sit.)*

**"Grainy. Cluttered. Generic. The kind of product shot you'd find on any wholesale catalogue."**

**"Here's the thing: this brand is leaving money on the table — not because their product is bad, but because their visual identity signals 'commodity' in a market that rewards 'premium.'"**

**"Design is not aesthetics. Design is a business lever. A better-looking product page converts better, commands a higher price, and builds a brand instead of a SKU."**

**"The problem is that identifying *which* product has this gap, and then *fixing* it, requires a team of analysts, strategists, and designers. Most founders don't have that."**

**"Aura automates all of it."**

---

## 🎬 SEGMENT 3 — The Demo `[1:00 – 2:00]`

*(Screen share. Aura frontend is open. Demo Mode is toggled ON — visible in the nav bar.)*

---

**"I'm on the Aura dashboard. Demo Mode is active — this uses a pre-cached dataset so I can show you the full flow without any API wait time."**

*(Type or paste the Amazon URL into the search bar.)*

**"I paste a product URL. One click."**

*(Hit Search. The LoadingTerminal animates.)*

**"Aura's intelligence layer is now running. Behind the scenes: Firecrawl is scraping the competitive landscape. Gemini is reading the market data and asking: which product has the highest revenue but the worst visual identity?"**

*(Results appear. Scroll to Market Table.)*

**"Here's our competitive map. Ten products, ranked. Estimated monthly revenue. Aesthetic scores. Gemini has already identified our target."**

*(Scroll down to LuxeUpgrade — Before/After comparison.)*

**"And here's the transformation. Left: the original Amazon listing image — flat, generic. Right: what this product *should* look like when positioned as a luxury offering."**

**"Same product. Different story."**

*(Scroll down to Aura Brand Kit.)*

**"Now here's what I'm most proud of — the Aura Brand Kit."**

**"Three things a founding team can act on immediately:**

**One: the Revenue Opportunity — Aura estimates a 34% revenue lift if this aesthetic gap is closed. That's not a guess. It's derived from the market's own pricing and conversion data.**

**Two: the Competitor Kill Strategy. One sentence. Sharp. Actionable. Gemini tells you exactly which weakness in the #1 competitor you should exploit — and how.**

**And three: the Social Preview. A mock Instagram post. Your product, re-shot with high-fidelity studio lighting. With an AI-crafted caption and tagline. You can even copy the caption with one click — ready to hand off to a content team or post directly.**

---

## 🎬 SEGMENT 4 — The Tech `[2:00 – 2:30]`

*(Optional: show a simple architecture diagram or just speak to camera.)*

---

**"Let me quickly walk you through how this actually works under the hood — because the engineering choices matter.**

**The backend is a modular Express orchestration layer in TypeScript. Three services.**

**The Scraper uses Firecrawl SDK v4 to extract the full markdown. I added an image-cleaning layer that automatically retrieves high-resolution master photos from Amazon by stripping URL modifiers — providing a perfect anchor for our generation.**

**The Analyzer passes that data to Gemini 2.5 Flash via Vertex AI REST calls. I engineered the prompt to act as a luxury brand strategist — calculating a proprietary review multiplier for accurate revenue forecasting while outputting a strictly typed JSON schema.**

**The Generator is the star. It uses Vertex AI's image modality — specifically Gemini 2.5 Flash Image — to perform an 'Identity-Preserving' transformation. It takes the original product photo as a reference and re-renders it in a premium editorial setting. No hallucinations, just high-end brand elevation.**

---

## 🎬 SEGMENT 5 — What's Next `[2:30 – 3:00]`

*(Face camera. Slow down. This is the vision beat.)*

---

**"Aura v1 is a proof of concept. But the roadmap is clear.**

**The next version adds a fully automated Go-To-Market pipeline. You paste a URL. Aura doesn't just analyze — it generates the A/B test copy, the ad creative brief, and the Shopify product description. All in one click.**

**After that: Shopify integration. Aura as a store plugin. Every product, automatically scored and improved on upload.**

**The long-term vision: Aura as the AI co-founder for every D2C brand that can't afford a creative director.**

**I built this in [X days/hours] — and I'm just getting started.**

**Thank you."**

*(End on the Aura dashboard. Let the Brand Kit sit on screen for a beat before cutting.)*

---

## ⏱ Timing Reference

| Segment | Content | Duration |
|---|---|---|
| 1 | Intro + Personal Details | 0:00 – 0:30 |
| 2 | The Problem | 0:30 – 1:00 |
| 3 | Live Demo | 1:00 – 2:00 |
| 4 | The Tech | 2:00 – 2:30 |
| 5 | Vision & Close | 2:30 – 3:00 |

---

## 📋 Pre-Recording Checklist

- [ ] Backend running at `localhost:5000` (`npm run dev` in `/backend`)
- [ ] Frontend running at `localhost:3000` (`npm run dev` in `/frontend`)
- [ ] **Demo Mode toggled ON** in the nav bar
- [ ] Amazon URL ready to paste (XYXX Polo or similar)
- [ ] Browser zoom at 90% for comfortable screen recording
- [ ] Mic tested. No background noise.
- [ ] BITS Pilani details, CGPA, and Kaggle rank confirmed

---

*Aura — Market Intelligence Platform | Built with Antigravity*

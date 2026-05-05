import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";

dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export interface AnalyzedProduct {
  title: string;
  price: string;
  estRevenue: string;
  imageUrl: string;
  aestheticScore: number;
}

export interface AnalysisResult {
  targetProduct: AnalyzedProduct;
  topList: AnalyzedProduct[];
  revenueOpportunity: string;
  competitorKillStrategy: string;
  luxuryTagline: string;
}

export async function analyzeMarketData(scrapedData: string): Promise<AnalysisResult> {
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    systemInstruction: `You are a luxury brand strategist and market intelligence expert.
Analyze scraped product data and identify the "Aesthetic Gap":
the product with the highest revenue but the most generic, cluttered, or low-end photography/positioning.
Estimate monthly revenue by assuming 1 review = 75 monthly sales.
Return ONLY a valid JSON object — no markdown, no code fences.`,
  });

  const prompt = `Analyze the following scraped market data (Amazon listings in markdown format).

Return a JSON object with EXACTLY this structure:
{
  "targetProduct": {
    "title": "...",
    "price": "...",
    "estRevenue": "...",
    "imageUrl": "...",
    "aestheticScore": 3
  },
  "topList": [
    {
      "title": "...",
      "price": "...",
      "estRevenue": "...",
      "imageUrl": "...",
      "aestheticScore": 7
    }
  ],
  "revenueOpportunity": "Est. +28% Revenue Lift",
  "competitorKillStrategy": "One specific, sharp, actionable sentence on how the target product can take market share from the #1 competitor by exploiting their specific weakness.",
  "luxuryTagline": "A short, 3-5 word minimalist high-end tagline for the transformed product."
}

Rules:
- targetProduct is the ONE product with the biggest aesthetic gap (high revenue, low aesthetics).
- topList is an array of up to 10 products from the data.
- revenueOpportunity must reference a specific % lift estimate (e.g. "Est. +32% Revenue Lift").
- competitorKillStrategy must name a concrete tactic related to the actual product category.
- luxuryTagline must feel like a luxury fashion brand slogan (short, evocative, minimalist).

Data:
${scrapedData.substring(0, 50000)}
`;

  try {
    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
      },
    });

    const responseText = result.response.text();
    console.log(`[Analyzer] Step 2: Analysis complete.`);
    return JSON.parse(responseText) as AnalysisResult;
  } catch (error) {
    console.error("[Analyzer] Error analyzing data:", error);
    throw error;
  }
}

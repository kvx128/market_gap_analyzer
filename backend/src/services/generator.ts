import axios from "axios";
import https from "https";
import http from "http";
import dotenv from "dotenv";

dotenv.config();

// ---------------------------------------------------------------------------
// Two-model architecture:
//   1. gemini-2.5-flash  → text analysis + crafts the image generation prompt
//                          (done in analyzer.ts — result passed to this module)
//   2. gemini-2.5-flash-image (image modality) → generates the actual image
//      using the prompt crafted by gemini-2.5-flash
//
// Same API key, two different models, two different jobs.
// ---------------------------------------------------------------------------

const IMAGE_GEN_MODEL = "gemini-2.5-flash-image";

/**
 * Fetch an image URL → base64 + MIME type (used for the reference "before" image).
 * Sets correct Referer and User-Agent to bypass CDN hotlink protection.
 * Returns null on any failure — we never crash due to an inaccessible image.
 */
async function fetchImageAsBase64(
  url: string
): Promise<{ base64: string; mimeType: string } | null> {
  return new Promise((resolve) => {
    if (!url || !url.startsWith("http")) { resolve(null); return; }

    let referer = "https://www.google.com/";
    try { referer = new URL(url).origin + "/"; } catch { /* keep default */ }

    const protocol = url.startsWith("https") ? https : http;
    const req = protocol.get(
      url,
      {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36",
          Accept: "image/webp,image/apng,image/*,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.9",
          Referer: referer,
          "Cache-Control": "no-cache",
        },
        timeout: 8000,
      },
      (res) => {
        if (res.statusCode && res.statusCode >= 300) {
          console.warn(`[Generator] Image fetch returned ${res.statusCode} — skipping reference image.`);
          resolve(null);
          return;
        }
        const mimeType = res.headers["content-type"]?.split(";")[0] || "image/jpeg";
        if (!mimeType.startsWith("image/")) { resolve(null); return; }
        const chunks: Buffer[] = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => {
          const buf = Buffer.concat(chunks);
          // Must be at least 5KB — 1×1 tracking pixels and error pages are smaller
          if (buf.length < 5000) { resolve(null); return; }
          resolve({ base64: buf.toString("base64"), mimeType });
        });
        res.on("error", () => resolve(null));
      }
    );
    req.on("error", () => resolve(null));
    req.on("timeout", () => { req.destroy(); resolve(null); });
  });
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

export interface GeneratorInput {
  /** Product title — used for logging and fallback prompt construction */
  productTitle: string;
  /**
   * Image generation prompt crafted by gemini-2.5-flash during analysis.
   * This is the PRIMARY input to the image model — NOT constructed here.
   */
  imageGenerationPrompt: string;
  /** Direct URL to the scraped product image — used as visual reference if accessible */
  originalImageUrl?: string;
}

/**
 * Generate a luxury editorial image using the Gemini image generation model.
 *
 * Flow:
 *   1. Try to load the scraped product image as a reference (fetchImageAsBase64)
 *   2. If reference image available: ask model to RE-PHOTOGRAPH the same product with luxury lighting
 *   3. If no reference: use the imageGenerationPrompt from gemini-flash to generate from text
 *   4. Returns a base64 data URL (data:image/...) or null on failure
 *      — null means "no image", NOT a fallback polo shirt
 */
export async function generateLuxuryRender(input: GeneratorInput): Promise<string | null> {
  if (!process.env.GEMINI_API_KEY) {
    console.warn("[Generator] GEMINI_API_KEY not set — skipping image generation.");
    return null;
  }

  const { productTitle, imageGenerationPrompt, originalImageUrl } = input;

  try {
    const projectId = process.env.VERTEX_PROJECT_ID || "366509876542";
    const region = process.env.VERTEX_REGION || "us-central1";
    const url = `https://${region}-aiplatform.googleapis.com/v1/projects/${projectId}/locations/${region}/publishers/google/models/${IMAGE_GEN_MODEL}:generateContent?key=${process.env.GEMINI_API_KEY}`;

    console.log(`[Generator] Model: ${IMAGE_GEN_MODEL}`);
    console.log(`[Generator] Product: "${productTitle.slice(0, 60)}"`);

    // Try to load the reference product image
    let referenceImage: { base64: string; mimeType: string } | null = null;
    if (originalImageUrl) {
      console.log(`[Generator] Fetching reference image: ${originalImageUrl.slice(0, 80)}`);
      referenceImage = await fetchImageAsBase64(originalImageUrl);
      if (referenceImage) {
        console.log(`[Generator] Reference image loaded (${Math.round(referenceImage.base64.length * 0.75 / 1024)}KB)`);
      } else {
        console.warn(`[Generator] Could not load reference image — will generate from text prompt.`);
      }
    }

    // Build the prompt parts
    // The imageGenerationPrompt is from gemini-2.5-flash — it already knows the product category
    const parts: any[] = [];

    if (referenceImage) {
      // Mode A: re-photograph the actual product with luxury lighting
      parts.push({
        inlineData: {
          mimeType: referenceImage.mimeType,
          data: referenceImage.base64,
        },
      });
      parts.push({
        text: `This is the original product image. Generate a NEW luxury editorial photograph of this EXACT SAME product.

${imageGenerationPrompt}

STRICT CONSTRAINTS:
- Keep the product IDENTICAL: same type, same color, same design — do NOT change what the product is
- Only improve the presentation: pure white studio background, professional lighting
- No people, no mannequins, no hands, no background props
- No text overlays, no watermarks, no logos in the background
- The product must occupy 70-80% of the frame`,
      });
    } else {
      // Mode B: text-only generation using the prompt from gemini-flash
      parts.push({
        text: imageGenerationPrompt,
      });
    }

    console.log(`[Generator] Calling ${IMAGE_GEN_MODEL} for image generation...`);
    
    const result = await axios.post(url, {
      contents: [{ role: "user", parts }],
      generationConfig: { responseModalities: ["IMAGE"] },
    });

    const candidates = result.data.candidates;
    if (!candidates?.length) {
      console.warn("[Generator] No candidates returned from image model.");
      return null;
    }

    for (const candidate of candidates) {
      for (const part of candidate.content?.parts ?? []) {
        if (part.inlineData?.mimeType?.startsWith("image/")) {
          const { mimeType, data } = part.inlineData;
          const sizeKb = Math.round((data.length * 0.75) / 1024);
          console.log(`[Generator] Image generated: ${mimeType}, ~${sizeKb}KB`);
          return `data:${mimeType};base64,${data}`;
        }
      }
    }

    console.warn("[Generator] Model returned no image part — returning null.");
    return null;
  } catch (err) {
    const msg = (err as Error).message;
    console.error("[Generator] Image generation failed:", msg);
    // Specific known issues
    if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) {
      console.warn("[Generator] Rate limit hit — returning null.");
    } else if (msg.includes("SAFETY") || msg.includes("safety")) {
      console.warn("[Generator] Safety filter triggered — returning null.");
    }
    return null;
  }
}

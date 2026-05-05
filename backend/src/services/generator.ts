import dotenv from "dotenv";

dotenv.config();

/**
 * Extracts a short, clean category keyword from a long product title.
 * e.g. "Allen Solly Men's Polo T-Shirt | Comfortable Rich Cotton..." → "polo shirt"
 */
function extractCategory(productName: string): string {
  const lower = productName.toLowerCase();

  const categories: [RegExp, string][] = [
    [/polo/i, "polo shirt"],
    [/t[-\s]?shirt|tshirt/i, "t-shirt"],
    [/shirt/i, "shirt"],
    [/jeans|denim/i, "jeans"],
    [/trouser|pant/i, "trousers"],
    [/jacket|blazer/i, "jacket"],
    [/hoodie|sweatshirt/i, "hoodie"],
    [/dress/i, "dress"],
    [/saree|sari/i, "saree"],
    [/kurta/i, "kurta"],
    [/sneaker|shoe|footwear/i, "sneakers"],
    [/watch/i, "luxury watch"],
    [/bag|backpack|handbag/i, "bag"],
    [/sunglasses|glasses/i, "sunglasses"],
    [/perfume|fragrance/i, "perfume"],
  ];

  for (const [pattern, label] of categories) {
    if (pattern.test(lower)) return label;
  }

  // Fallback: use first 3 words
  return productName.split(/[\s|,]+/).slice(0, 3).join(" ");
}

/**
 * Generates a luxury render URL for a given product.
 * Uses loremflickr.com with a clean, category-aware keyword.
 */
export async function generateLuxuryRender(productName: string): Promise<string> {
  const category = extractCategory(productName);
  const keyword = encodeURIComponent(`${category} luxury minimalist`);
  const renderUrl = `https://loremflickr.com/800/800/${keyword}`;

  console.log(`[Generator] Step 3: Category detected → "${category}"`);
  console.log(`[Generator] Step 3: Render URL → ${renderUrl}`);

  return renderUrl;
}

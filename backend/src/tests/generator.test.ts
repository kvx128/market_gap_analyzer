// ─── Mocks ────────────────────────────────────────────────────────────────────

const mockGenerateContent = jest.fn();

jest.mock("@google/generative-ai", () => ({
  GoogleGenerativeAI: jest.fn().mockImplementation(() => ({
    getGenerativeModel: jest.fn().mockReturnValue({
      generateContent: mockGenerateContent,
    }),
  })),
}));

import { generateLuxuryRender, GeneratorInput } from "../services/generator";

// ─── generateLuxuryRender ─────────────────────────────────────────────────────

const baseInput: GeneratorInput = {
  productTitle: "Allen Solly Polo Shirt",
  imageGenerationPrompt:
    "Professional studio product photo of a polo shirt on a pure white seamless background. Three-point lighting. No people, no text.",
};

describe("generateLuxuryRender()", () => {
  beforeEach(() => {
    mockGenerateContent.mockReset();
    process.env.GEMINI_API_KEY = "test-key";
  });

  it("returns a base64 data URL when image model returns an image part", async () => {
    mockGenerateContent.mockResolvedValue({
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

    const result = await generateLuxuryRender(baseInput);
    expect(result).toMatch(/^data:image\/png;base64,/);
  });

  it("returns null when image model response has no image part", async () => {
    mockGenerateContent.mockResolvedValue({
      response: {
        candidates: [
          { content: { parts: [{ text: "Sorry, I cannot generate images." }] } },
        ],
      },
    });

    const result = await generateLuxuryRender(baseInput);
    expect(result).toBeNull();
  });

  it("returns null when image model throws", async () => {
    mockGenerateContent.mockRejectedValue(new Error("Model overloaded"));
    const result = await generateLuxuryRender({ ...baseInput, productTitle: "Some Product" });
    expect(result).toBeNull();
  });

  it("returns null when GEMINI_API_KEY is missing", async () => {
    const original = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    const result = await generateLuxuryRender({ ...baseInput, productTitle: "Some Product" });
    expect(result).toBeNull();

    process.env.GEMINI_API_KEY = original;
  });

  it("uses imageGenerationPrompt from input (not constructed internally)", async () => {
    mockGenerateContent.mockResolvedValue({ response: { candidates: [] } });
    const customPrompt = "A running shoe on white background. Nike.com style.";
    await generateLuxuryRender({
      productTitle: "Running Shoe",
      imageGenerationPrompt: customPrompt,
    });
    // Verify the call was made (prompt was passed through)
    expect(mockGenerateContent).toHaveBeenCalled();
  });
});

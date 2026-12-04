import type { Doc } from "@lib/readbility";

const mockGenerateContent = jest.fn();
const mockGetGenerativeModel = jest.fn(() => ({
  generateContent: mockGenerateContent,
}));

jest.mock("@google/generative-ai", () => ({
  GoogleGenerativeAI: jest.fn().mockImplementation(() => ({
    getGenerativeModel: mockGetGenerativeModel,
  })),
}));

import GeminiSummarizer from "./gemini";

const doc = {
  title: "An article",
  textContent: "Some text",
  language: "de",
} as Doc;

const settings = {
  apikey: "key",
  model: "gemini-4-hydrogen",
  timeoutMs: 30_000,
};

beforeEach(() => {
  mockGetGenerativeModel.mockClear();
  mockGenerateContent.mockReset().mockResolvedValue({
    response: { text: () => "a summary" },
  });
});

describe("Gemini summarizer", () => {
  test("sends a custom system prompt with the target language", async () => {
    await expect(
      GeminiSummarizer.summarize(doc, {
        ...settings,
        systemPrompt: "Answer in {{language}} only.",
      }),
    ).resolves.toBe("a summary");

    const [request] = mockGenerateContent.mock.calls[0];
    expect(request.systemInstruction).toBe("Answer in de only.");
  });

  test("falls back to the default model when none is configured", async () => {
    await GeminiSummarizer.summarize(doc, { apikey: "key", timeoutMs: 30_000 });

    expect(mockGetGenerativeModel).toHaveBeenCalledWith(
      { model: "gemini-4-hydrogen" },
      expect.anything(),
    );
  });
});

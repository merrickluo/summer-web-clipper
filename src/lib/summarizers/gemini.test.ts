import type { Doc } from "@lib/readbility";

const mockGenerateContent = jest.fn();
const mockGenerateContentStream = jest.fn();
const mockGetGenerativeModel = jest.fn(() => ({
  generateContent: mockGenerateContent,
  generateContentStream: mockGenerateContentStream,
}));

jest.mock("@google/generative-ai", () => ({
  GoogleGenerativeAI: jest.fn().mockImplementation(() => ({
    getGenerativeModel: mockGetGenerativeModel,
  })),
}));

import GeminiSummarizer from "./gemini";

const words = (count: number): string =>
  Array.from({ length: count }, (_, index) => `w${index}`).join(" ");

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
  mockGenerateContentStream.mockReset();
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

  test("bounds an oversized document body to the shared word budget", async () => {
    await GeminiSummarizer.summarize(
      { ...doc, title: "Title", textContent: words(20010) },
      settings,
    );

    const [request] = mockGenerateContent.mock.calls[0];
    const content: string = request.contents[0].parts[0].text;
    expect(content.split(" ")).toHaveLength(20000);
    expect(content.startsWith("Title w0 ")).toBe(true);
  });

  test("honors a configured word limit and allows 0 for no limit", async () => {
    await GeminiSummarizer.summarize(
      { ...doc, title: "Title", textContent: words(20) },
      { ...settings, wordLimit: 5 },
    );

    const limited: string =
      mockGenerateContent.mock.calls[0][0].contents[0].parts[0].text;
    expect(limited).toBe("Title w0 w1 w2 w3");

    await GeminiSummarizer.summarize(
      { ...doc, title: "Title", textContent: words(20010) },
      { ...settings, wordLimit: 0 },
    );

    const unlimited: string =
      mockGenerateContent.mock.calls[1][0].contents[0].parts[0].text;
    expect(unlimited.split(" ")).toHaveLength(20011);
  });

  describe("streaming", () => {
    test("streams deltas via generateContentStream and returns full text", async () => {
      async function* chunks() {
        yield { text: () => "" };
        yield { text: () => "Part 1" };
        yield { text: () => " Part 2" };
      }

      mockGenerateContentStream.mockResolvedValue({
        stream: chunks(),
        response: Promise.resolve({ text: () => "Part 1 Part 2" }),
      });

      const deltas: string[] = [];
      await expect(
        GeminiSummarizer.summarize(doc, {
          ...settings,
          stream: true,
          onChunk: (delta) => deltas.push(delta),
        }),
      ).resolves.toBe("Part 1 Part 2");

      expect(deltas).toEqual(["Part 1", " Part 2"]);
      expect(mockGenerateContent).not.toHaveBeenCalled();
      const [, requestOptions] = mockGenerateContentStream.mock.calls[0];
      expect(requestOptions.signal).toBeInstanceOf(AbortSignal);
      expect(requestOptions.timeout).toBeUndefined();
    });

    test("rejects when the stream finishes without text", async () => {
      async function* chunks() {
        yield { text: () => "" };
      }

      mockGenerateContentStream.mockResolvedValue({
        stream: chunks(),
        response: Promise.resolve({ text: () => "" }),
      });

      await expect(
        GeminiSummarizer.summarize(doc, { ...settings, stream: true }),
      ).rejects.toThrow(new Error("Gemini stream ended without message content"));
    });

    test("keeps streaming past the timeout duration as long as chunks arrive", async () => {
      async function* chunks() {
        yield { text: () => "a" };
        await new Promise((r) => setTimeout(r, 30));
        yield { text: () => "b" };
        await new Promise((r) => setTimeout(r, 30));
      }

      mockGenerateContentStream.mockResolvedValue({
        stream: chunks(),
        response: Promise.resolve({ text: () => "ab" }),
      });

      await expect(
        GeminiSummarizer.summarize(doc, {
          ...settings,
          timeoutMs: 50,
          stream: true,
        }),
      ).resolves.toBe("ab");
    });

    test("times out when the stream stalls between chunks", async () => {
      async function* chunks() {
        yield { text: () => "a" };
        await new Promise(() => {});
      }

      mockGenerateContentStream.mockResolvedValue({
        stream: chunks(),
        response: Promise.reject(new Error("aborted")),
      });

      await expect(
        GeminiSummarizer.summarize(doc, {
          ...settings,
          timeoutMs: 25,
          stream: true,
        }),
      ).rejects.toThrow(new Error("Gemini request timed out after 25ms"));
    });

    test("aborts when the caller signal aborts mid-stream", async () => {
      const caller = new AbortController();
      const reason = new Error("caller aborted");

      async function* chunks() {
        yield { text: () => "a" };
        await new Promise(() => {});
      }

      mockGenerateContentStream.mockResolvedValue({
        stream: chunks(),
        response: Promise.reject(reason),
      });

      await expect(
        GeminiSummarizer.summarize(doc, {
          ...settings,
          timeoutMs: 1000,
          stream: true,
          onChunk: () => caller.abort(reason),
          signal: caller.signal,
        }),
      ).rejects.toBe(reason);
    });
  });
});

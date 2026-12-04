import type { Doc } from "@lib/readbility";
import ClaudeSummarizer from "./claude";

const originalFetch = globalThis.fetch;
const fetchMock = jest.fn();

const words = (count: number): string =>
  Array.from({ length: count }, (_, index) => `w${index}`).join(" ");

const doc = {
  title: "An article",
  textContent: "Some text",
  language: "de",
} as Doc;

const settings = {
  apikey: "key",
  model: "claude-haiku-4-5-20251001",
  timeoutMs: 30_000,
};

const completion = (text: string) =>
  new Response(JSON.stringify({ content: [{ type: "text", text }] }));

beforeEach(() => {
  fetchMock.mockReset();
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});

afterAll(() => {
  globalThis.fetch = originalFetch;
});

describe("Claude summarizer", () => {
  test("returns the text block of the response", async () => {
    fetchMock.mockResolvedValue(completion("a summary"));

    await expect(ClaudeSummarizer.summarize(doc, settings)).resolves.toBe(
      "a summary",
    );
  });

  test("sends the document language and an abort signal", async () => {
    fetchMock.mockResolvedValue(completion("a summary"));

    await ClaudeSummarizer.summarize(doc, settings);

    const [, init] = fetchMock.mock.calls[0];
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(JSON.parse(init.body).system).toContain("in de");
  });

  test("falls back to the default model when none is configured", async () => {
    fetchMock.mockResolvedValue(completion("a summary"));

    await ClaudeSummarizer.summarize(doc, { apikey: "key", timeoutMs: 30_000 });

    const [, init] = fetchMock.mock.calls[0];
    expect(JSON.parse(init.body).model).toBe("claude-haiku-5-5");
  });

  test("uses a custom system prompt with the document language filled in", async () => {
    fetchMock.mockResolvedValue(completion("a summary"));

    await ClaudeSummarizer.summarize(doc, {
      ...settings,
      systemPrompt: "Answer in {{language}} only.",
    });

    const [, init] = fetchMock.mock.calls[0];
    expect(JSON.parse(init.body).system).toBe("Answer in de only.");
  });

  test("prefers the configured summary language over the document language", async () => {
    fetchMock.mockResolvedValue(completion("a summary"));

    await ClaudeSummarizer.summarize(doc, { ...settings, language: "fr" });

    const [, init] = fetchMock.mock.calls[0];
    expect(JSON.parse(init.body).system).toContain("in fr");
  });

  test("bounds an oversized document to the shared word budget", async () => {
    fetchMock.mockResolvedValue(completion("a summary"));

    await ClaudeSummarizer.summarize(
      { ...doc, textContent: words(20010) },
      settings,
    );

    const [, init] = fetchMock.mock.calls[0];
    const content: string = JSON.parse(init.body).messages[0].content;
    expect(content).toContain("w19999");
    expect(content).not.toContain("w20000");
  });

  test("honors a configured word limit and allows 0 for no limit", async () => {
    fetchMock.mockResolvedValueOnce(completion("a summary"));
    await ClaudeSummarizer.summarize(
      { ...doc, textContent: words(20) },
      { ...settings, wordLimit: 5 },
    );

    const limited: string = JSON.parse(fetchMock.mock.calls[0][1].body)
      .messages[0].content;
    expect(limited).toContain("w4");
    expect(limited).not.toContain("w5");

    fetchMock.mockResolvedValueOnce(completion("a summary"));
    await ClaudeSummarizer.summarize(
      { ...doc, textContent: words(20010) },
      { ...settings, wordLimit: 0 },
    );

    const unlimited: string = JSON.parse(fetchMock.mock.calls[1][1].body)
      .messages[0].content;
    expect(unlimited).toContain("w20009");
  });

  test("rejects with a clear error when the api key is missing", async () => {
    await expect(
      ClaudeSummarizer.summarize(doc, { timeoutMs: 30_000 }),
    ).rejects.toThrow("Claude API key not set");
  });

  test("rejects with the status and body for a failed request", async () => {
    fetchMock.mockResolvedValue(new Response("invalid api key", { status: 401 }));

    await expect(ClaudeSummarizer.summarize(doc, settings)).rejects.toThrow(
      new Error("Claude API request failed (401): invalid api key"),
    );
  });
});

import type { Doc } from "@lib/readbility";
import OpenAISummarizer from "./openai";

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
  baseurl: "https://api.example.test",
  apikey: "key",
  model: "model",
  timeoutMs: 30_000,
};

const completion = (text: string) =>
  new Response(JSON.stringify({ choices: [{ message: { content: text } }] }));

beforeEach(() => {
  fetchMock.mockReset();
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});

afterAll(() => {
  globalThis.fetch = originalFetch;
});

describe("OpenAI summarizer", () => {
  test("sends a custom system prompt with the target language", async () => {
    fetchMock.mockResolvedValue(completion("a summary"));

    await expect(
      OpenAISummarizer.summarize(doc, {
        ...settings,
        systemPrompt: "Answer in {{language}} only.",
      }),
    ).resolves.toBe("a summary");

    const [, init] = fetchMock.mock.calls[0];
    expect(JSON.parse(init.body).messages[0]).toEqual({
      role: "system",
      content: "Answer in de only.",
    });
    expect(JSON.parse(init.body).stream).toBeUndefined();
  });

  test("streams deltas when stream option is enabled", async () => {
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(
          encoder.encode('data: {"choices":[{"delta":{"content":"Part 1"}}]}\n\n'),
        );
        controller.enqueue(
          encoder.encode('data: {"choices":[{"delta":{"content":" Part 2"}}]}\n\n'),
        );
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      },
    });
    fetchMock.mockResolvedValue(
      new Response(stream, {
        headers: { "content-type": "text/event-stream" },
      }),
    );

    const deltas: string[] = [];
    await expect(
      OpenAISummarizer.summarize(doc, {
        ...settings,
        stream: true,
        onChunk: (delta) => deltas.push(delta),
      }),
    ).resolves.toBe("Part 1 Part 2");

    expect(deltas).toEqual(["Part 1", " Part 2"]);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).stream).toBe(true);
  });

  test("bounds an oversized document body to the shared word budget", async () => {
    fetchMock.mockResolvedValue(completion("a summary"));

    await OpenAISummarizer.summarize(
      { ...doc, title: "Title", textContent: words(20010) },
      settings,
    );

    const [, init] = fetchMock.mock.calls[0];
    const content: string = JSON.parse(init.body).messages[1].content;
    expect(content.split(" ")).toHaveLength(20000);
    expect(content.startsWith("Title w0 ")).toBe(true);
  });

  test("honors a configured word limit and allows 0 for no limit", async () => {
    fetchMock.mockResolvedValueOnce(completion("a summary"));
    await OpenAISummarizer.summarize(
      { ...doc, title: "Title", textContent: words(20) },
      { ...settings, wordLimit: 5 },
    );

    const limited: string = JSON.parse(fetchMock.mock.calls[0][1].body)
      .messages[1].content;
    expect(limited.split(" ")).toHaveLength(5);
    expect(limited).toBe("Title w0 w1 w2 w3");

    fetchMock.mockResolvedValueOnce(completion("a summary"));
    await OpenAISummarizer.summarize(
      { ...doc, title: "Title", textContent: words(20010) },
      { ...settings, wordLimit: 0 },
    );

    const unlimited: string = JSON.parse(fetchMock.mock.calls[1][1].body)
      .messages[1].content;
    expect(unlimited.split(" ")).toHaveLength(20011);
  });
});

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

  describe("streaming", () => {
    const encoder = new TextEncoder();

    const sseResponse = (chunks: string[], status = 200) => {
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          for (const chunk of chunks) {
            controller.enqueue(encoder.encode(chunk));
          }
          controller.close();
        },
      });
      return new Response(stream, {
        status,
        headers: { "content-type": "text/event-stream" },
      });
    };

    test("streams text_delta events across split chunks and returns full text", async () => {
      fetchMock.mockResolvedValue(
        sseResponse([
          "event: message_start\ndata: {\"type\":\"message_start\"}\n\n",
          "event: ping\ndata: {\"type\":\"ping\"}\n\n",
          "event: content_block_delta\ndata: {\"type\":\"content_block_delta\",\"delta\":{\"type\":\"thinking_delta\",\"thinking\":\"hmm\"}}\n\n",
          "event: content_block_delta\ndata: {\"type\":\"content_block_delta\",\"delta\":{\"type\":\"text_delta\",\"text\":\"Hel",
          "lo \"}}\n\nevent: content_block_delta\ndata: {\"type\":\"content_block_delta\",\"delta\":{\"type\":\"text_delta\",\"text\":\"Claude\"}}\r\n\r\n",
          "event: message_stop\ndata: {\"type\":\"message_stop\"}\n\n",
        ]),
      );

      const deltas: string[] = [];
      await expect(
        ClaudeSummarizer.summarize(doc, {
          ...settings,
          stream: true,
          onChunk: (delta) => deltas.push(delta),
        }),
      ).resolves.toBe("Hello Claude");

      expect(deltas).toEqual(["Hello ", "Claude"]);
      const [, init] = fetchMock.mock.calls[0];
      expect(JSON.parse(init.body).stream).toBe(true);
      expect(init.headers.accept).toBe("text/event-stream");
    });

    test("falls back when the endpoint returns application/json", async () => {
      fetchMock.mockResolvedValue(
        new Response(
          JSON.stringify({ content: [{ type: "text", text: "plain json" }] }),
          { headers: { "content-type": "application/json" } },
        ),
      );

      const deltas: string[] = [];
      await expect(
        ClaudeSummarizer.summarize(doc, {
          ...settings,
          stream: true,
          onChunk: (delta) => deltas.push(delta),
        }),
      ).resolves.toBe("plain json");
      expect(deltas).toEqual(["plain json"]);
    });

    test("rejects with status and body for a failed streaming request", async () => {
      fetchMock.mockResolvedValue(new Response("overloaded", { status: 529 }));

      await expect(
        ClaudeSummarizer.summarize(doc, { ...settings, stream: true }),
      ).rejects.toThrow(new Error("Claude API request failed (529): overloaded"));
    });

    test("surfaces in-stream error events", async () => {
      fetchMock.mockResolvedValue(
        sseResponse([
          'event: error\ndata: {"type":"error","error":{"type":"overloaded_error","message":"Overloaded"}}\n\n',
        ]),
      );

      await expect(
        ClaudeSummarizer.summarize(doc, { ...settings, stream: true }),
      ).rejects.toThrow(new Error("Claude stream error: Overloaded"));
    });

    test("rejects when the stream ends without text content", async () => {
      fetchMock.mockResolvedValue(
        sseResponse(['data: {"type":"message_stop"}\n\n']),
      );

      await expect(
        ClaudeSummarizer.summarize(doc, { ...settings, stream: true }),
      ).rejects.toThrow(
        new Error("Claude stream ended without message content"),
      );
    });

    test("keeps streaming past the timeout duration as long as chunks arrive", async () => {
      const stream = new ReadableStream<Uint8Array>({
        async start(controller) {
          controller.enqueue(
            encoder.encode(
              'data: {"type":"content_block_delta","delta":{"type":"text_delta","text":"a"}}\n\n',
            ),
          );
          await new Promise((r) => setTimeout(r, 30));
          controller.enqueue(
            encoder.encode(
              'data: {"type":"content_block_delta","delta":{"type":"text_delta","text":"b"}}\n\n',
            ),
          );
          await new Promise((r) => setTimeout(r, 30));
          controller.enqueue(encoder.encode('data: {"type":"message_stop"}\n\n'));
          controller.close();
        },
      });
      fetchMock.mockResolvedValue(
        new Response(stream, { headers: { "content-type": "text/event-stream" } }),
      );

      await expect(
        ClaudeSummarizer.summarize(doc, {
          ...settings,
          timeoutMs: 50,
          stream: true,
        }),
      ).resolves.toBe("ab");
    });

    test("times out when the stream stalls between chunks", async () => {
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(
            encoder.encode(
              'data: {"type":"content_block_delta","delta":{"type":"text_delta","text":"a"}}\n\n',
            ),
          );
        },
      });
      fetchMock.mockResolvedValue(
        new Response(stream, { headers: { "content-type": "text/event-stream" } }),
      );

      await expect(
        ClaudeSummarizer.summarize(doc, {
          ...settings,
          timeoutMs: 25,
          stream: true,
        }),
      ).rejects.toThrow(new Error("Claude request timed out after 25ms"));
    });

    test("aborts when the caller signal aborts mid-stream", async () => {
      const caller = new AbortController();
      const reason = new Error("caller aborted");
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(
            encoder.encode(
              'data: {"type":"content_block_delta","delta":{"type":"text_delta","text":"a"}}\n\n',
            ),
          );
        },
      });
      fetchMock.mockResolvedValue(
        new Response(stream, { headers: { "content-type": "text/event-stream" } }),
      );

      await expect(
        ClaudeSummarizer.summarize(doc, {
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

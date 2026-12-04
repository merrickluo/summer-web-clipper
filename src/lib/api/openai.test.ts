import { REQUEST_TIMEOUT_MS } from "../http";
import { getCompletion } from "./openai";

const originalFetch = globalThis.fetch;
const fetchMock = jest.fn();
const baseurl = "https://api.example.test";
const messages = [{ role: "user", content: "hello" }];

beforeEach(() => {
  fetchMock.mockReset();
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});

afterAll(() => {
  globalThis.fetch = originalFetch;
});

describe("getCompletion", () => {
  test("returns the message content", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ choices: [{ message: { content: "hi" } }] })),
    );

    await expect(
      getCompletion(baseurl, "key", "model", messages, REQUEST_TIMEOUT_MS),
    ).resolves.toBe("hi");
    expect(fetchMock.mock.calls[0][0]).toBe(
      `${baseurl}/v1/chat/completions`,
    );
    expect(fetchMock.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
  });

  test("rejects with the status and body for a failed request", async () => {
    fetchMock.mockResolvedValue(
      new Response("invalid api key", { status: 401 }),
    );

    await expect(
      getCompletion(baseurl, "key", "model", messages, REQUEST_TIMEOUT_MS),
    ).rejects.toThrow(
      new Error("OpenAI-compatible request failed (401): invalid api key"),
    );
  });

  test("rejects when the response has no message content", async () => {
    const body = { choices: [] };
    fetchMock.mockResolvedValue(new Response(JSON.stringify(body)));

    await expect(
      getCompletion(baseurl, "key", "model", messages, REQUEST_TIMEOUT_MS),
    ).rejects.toThrow(
      new Error(
        `OpenAI-compatible response is missing message content: ${JSON.stringify(body)}`,
      ),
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

    test("streams SSE deltas across split chunks and returns full text", async () => {
      fetchMock.mockResolvedValue(
        sseResponse([
          ": keep-alive\n\n",
          'data: {"choices":[{"delta":{"role":"assistant"}}]}\n\n',
          'data: {"choices":[{"delta":{"reasoning_content":"thinking"}}]}\n\n',
          'data: {"choices":[{"delta":{"content":"Hel',
          'lo "}}]}\n\ndata: {"choices":[{"delta":{"content":"world"}}]}\r\n\r\n',
          'data: {"choices":[]}\n\n',
          "data: [DONE]\n\n",
        ]),
      );

      const deltas: string[] = [];
      await expect(
        getCompletion(baseurl, "key", "model", messages, REQUEST_TIMEOUT_MS, {
          stream: true,
          onChunk: (delta) => deltas.push(delta),
        }),
      ).resolves.toBe("Hello world");

      expect(deltas).toEqual(["Hello ", "world"]);
      const init = fetchMock.mock.calls[0][1];
      expect(JSON.parse(init.body)).toEqual({
        model: "model",
        messages,
        stream: true,
      });
      expect(init.headers.accept).toBe("text/event-stream");
    });

    test("falls back when an endpoint returns application/json", async () => {
      fetchMock.mockResolvedValue(
        new Response(
          JSON.stringify({ choices: [{ message: { content: "plain json" } }] }),
          { headers: { "content-type": "application/json; charset=utf-8" } },
        ),
      );

      const deltas: string[] = [];
      await expect(
        getCompletion(baseurl, "key", "model", messages, REQUEST_TIMEOUT_MS, {
          stream: true,
          onChunk: (delta) => deltas.push(delta),
        }),
      ).resolves.toBe("plain json");
      expect(deltas).toEqual(["plain json"]);
    });

    test("rejects with status and body for a failed streaming request", async () => {
      fetchMock.mockResolvedValue(
        new Response("rate limited", { status: 429 }),
      );

      await expect(
        getCompletion(baseurl, "key", "model", messages, REQUEST_TIMEOUT_MS, {
          stream: true,
        }),
      ).rejects.toThrow(
        new Error("OpenAI-compatible request failed (429): rate limited"),
      );
    });

    test("surfaces in-stream error events", async () => {
      fetchMock.mockResolvedValue(
        sseResponse([
          'data: {"error":{"message":"upstream overloaded"}}\n\n',
        ]),
      );

      await expect(
        getCompletion(baseurl, "key", "model", messages, REQUEST_TIMEOUT_MS, {
          stream: true,
        }),
      ).rejects.toThrow(
        new Error("OpenAI-compatible stream error: upstream overloaded"),
      );
    });

    test("rejects when the stream finishes with no message content", async () => {
      fetchMock.mockResolvedValue(
        sseResponse([
          'data: {"choices":[{"delta":{"role":"assistant"}}]}\n\n',
          "data: [DONE]\n\n",
        ]),
      );

      await expect(
        getCompletion(baseurl, "key", "model", messages, REQUEST_TIMEOUT_MS, {
          stream: true,
        }),
      ).rejects.toThrow(
        new Error("OpenAI-compatible stream ended without message content"),
      );
    });

    test("keeps streaming past the timeout duration as long as chunks arrive", async () => {
      const stream = new ReadableStream<Uint8Array>({
        async start(controller) {
          controller.enqueue(
            encoder.encode('data: {"choices":[{"delta":{"content":"a"}}]}\n\n'),
          );
          await new Promise((r) => setTimeout(r, 30));
          controller.enqueue(
            encoder.encode('data: {"choices":[{"delta":{"content":"b"}}]}\n\n'),
          );
          await new Promise((r) => setTimeout(r, 30));
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        },
      });
      fetchMock.mockResolvedValue(
        new Response(stream, {
          headers: { "content-type": "text/event-stream" },
        }),
      );

      // Total duration ~60ms > 50ms timeout, but gap between chunks is ~30ms < 50ms.
      await expect(
        getCompletion(baseurl, "key", "model", messages, 50, { stream: true }),
      ).resolves.toBe("ab");
    });

    test("times out when the stream stalls between chunks", async () => {
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(
            encoder.encode('data: {"choices":[{"delta":{"content":"a"}}]}\n\n'),
          );
          // Never close or send another chunk.
        },
      });
      fetchMock.mockResolvedValue(
        new Response(stream, {
          headers: { "content-type": "text/event-stream" },
        }),
      );

      await expect(
        getCompletion(baseurl, "key", "model", messages, 25, { stream: true }),
      ).rejects.toThrow(
        new Error("OpenAI-compatible request timed out after 25ms"),
      );
    });

    test("aborts when the caller signal aborts mid-stream", async () => {
      const caller = new AbortController();
      const cancelReason = new Error("caller aborted");
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(
            encoder.encode('data: {"choices":[{"delta":{"content":"a"}}]}\n\n'),
          );
        },
      });
      fetchMock.mockResolvedValue(
        new Response(stream, {
          headers: { "content-type": "text/event-stream" },
        }),
      );

      const promise = getCompletion(baseurl, "key", "model", messages, 1000, {
        stream: true,
        onChunk: () => caller.abort(cancelReason),
        signal: caller.signal,
      });

      await expect(promise).rejects.toBe(cancelReason);
    });
  });
});

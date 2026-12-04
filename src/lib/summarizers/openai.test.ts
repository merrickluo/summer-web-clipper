import type { Doc } from "@lib/readbility";
import OpenAISummarizer from "./openai";

const originalFetch = globalThis.fetch;
const fetchMock = jest.fn();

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
  });
});

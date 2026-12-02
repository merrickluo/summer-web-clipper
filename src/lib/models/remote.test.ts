import {
  fetchProviderModels,
  loadCachedModels,
  modelCacheKey,
  refreshProviderModels,
  saveCachedModels,
} from "./remote";

const originalFetch = globalThis.fetch;
const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});

afterEach(() => {
  delete (globalThis as any).chrome;
});

afterAll(() => {
  globalThis.fetch = originalFetch;
});

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

describe("modelCacheKey", () => {
  test("keys claude by provider id", () => {
    expect(modelCacheKey("claude")).toBe("claude");
  });

  test("keys gemini by baseurl when it overrides the official endpoint", () => {
    expect(modelCacheKey("gemini")).toBe("gemini");
    expect(
      modelCacheKey("gemini", "https://generativelanguage.googleapis.com"),
    ).toBe("gemini");
    expect(modelCacheKey("gemini", "https://gemini-proxy.test/")).toBe(
      "gemini:https://gemini-proxy.test",
    );
  });

  test("keys openai-compatible endpoints by normalized baseurl", () => {
    expect(modelCacheKey("openai", "https://api.openai.com/")).toBe(
      "openai:https://api.openai.com",
    );
    expect(modelCacheKey("openai", "  https://api.groq.com/openai/// ")).toBe(
      "openai:https://api.groq.com/openai",
    );
  });
});

describe("fetchProviderModels", () => {
  test("fetches and extracts Claude models with required Anthropic headers", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        data: [
          { id: "claude-sonnet-5-5" },
          { id: "claude-haiku-5-5" },
          { id: "claude-sonnet-5-5" },
        ],
      }),
    );

    const models = await fetchProviderModels({
      provider: "claude",
      apikey: "sk-ant-test",
    });

    expect(models).toEqual(["claude-sonnet-5-5", "claude-haiku-5-5"]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.anthropic.com/v1/models?limit=100");
    expect(init.method).toBe("GET");
    expect(init.headers).toMatchObject({
      "x-api-key": "sk-ant-test",
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  test("rejects Claude fetch when API key is missing", async () => {
    await expect(
      fetchProviderModels({ provider: "claude", apikey: "  " }),
    ).rejects.toThrow("Claude API key not set");
  });

  test("fetches Gemini models, filters to generateContent, and strips models/ prefix", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        models: [
          {
            name: "models/gemini-4-hydrogen",
            supportedGenerationMethods: ["generateContent", "countTokens"],
          },
          {
            name: "models/text-embedding-004",
            supportedGenerationMethods: ["embedContent"],
          },
          {
            name: "models/gemini-3.8-flash",
            supportedGenerationMethods: ["generateContent"],
          },
        ],
      }),
    );

    const models = await fetchProviderModels({
      provider: "gemini",
      apikey: "gem-key",
    });

    expect(models).toEqual(["gemini-4-hydrogen", "gemini-3.8-flash"]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models?pageSize=100",
    );
    expect(init.headers).toMatchObject({ "x-goog-api-key": "gem-key" });
  });

  test("rejects Gemini fetch when API key is missing", async () => {
    await expect(
      fetchProviderModels({ provider: "gemini", apikey: "" }),
    ).rejects.toThrow("Google API key not set");
  });

  test("fetches OpenAI-compatible models from {baseurl}/v1/models", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        data: [{ id: "gpt-6.2-sol" }, { id: "gpt-6-luna" }],
      }),
    );

    const models = await fetchProviderModels({
      provider: "openai",
      baseurl: "https://api.openai.com/",
      apikey: "sk-openai",
    });

    expect(models).toEqual(["gpt-6.2-sol", "gpt-6-luna"]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.openai.com/v1/models");
    expect(init.headers).toMatchObject({
      authorization: "Bearer sk-openai",
    });
  });

  test("fetches Gemini models from a baseurl override", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        models: [
          {
            name: "models/gemini-4-hydrogen",
            supportedGenerationMethods: ["generateContent"],
          },
        ],
      }),
    );

    const models = await fetchProviderModels({
      provider: "gemini",
      apikey: "gem-key",
      baseurl: "https://gemini-proxy.test/",
    });

    expect(models).toEqual(["gemini-4-hydrogen"]);
    const [url] = fetchMock.mock.calls[0];
    expect(url).toBe("https://gemini-proxy.test/v1beta/models?pageSize=100");
  });

  test("allows OpenAI-compatible fetch without an API key for local endpoints", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ data: [{ id: "llama3.3:latest" }] }),
    );

    const models = await fetchProviderModels({
      provider: "openai",
      baseurl: "http://localhost:11434",
    });

    expect(models).toEqual(["llama3.3:latest"]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://localhost:11434/v1/models");
    expect(init.headers).not.toHaveProperty("authorization");
  });

  test("rejects OpenAI-compatible fetch when baseurl is missing", async () => {
    await expect(
      fetchProviderModels({ provider: "openai", baseurl: " " }),
    ).rejects.toThrow("Base URL not set");
  });

  test("surfaces HTTP errors from provider /models endpoints", async () => {
    fetchMock.mockResolvedValue(new Response("Unauthorized", { status: 401 }));

    await expect(
      fetchProviderModels({ provider: "claude", apikey: "bad" }),
    ).rejects.toThrow("Claude models request failed (401): Unauthorized");
  });
});

describe("model cache storage", () => {
  test("saves and loads cached models by provider key without clobbering other entries", async () => {
    const store: Record<string, any> = {};
    (globalThis as any).chrome = {
      storage: {
        local: {
          get: jest.fn(async (key?: string) =>
            key ? { [key]: store[key] } : { ...store },
          ),
          set: jest.fn(async (patch: Record<string, any>) => {
            Object.assign(store, patch);
          }),
        },
      },
    };

    await saveCachedModels("claude", ["claude-haiku-5-5"], 1000);
    await saveCachedModels(
      "openai:https://api.openai.com",
      ["gpt-6.2-sol"],
      2000,
    );

    expect(await loadCachedModels("claude")).toEqual({
      models: ["claude-haiku-5-5"],
      updatedAt: 1000,
    });
    expect(await loadCachedModels("openai:https://api.openai.com")).toEqual({
      models: ["gpt-6.2-sol"],
      updatedAt: 2000,
    });
    expect(await loadCachedModels("gemini")).toBeUndefined();
  });

  test("refreshProviderModels fetches and persists the result", async () => {
    const store: Record<string, any> = {};
    (globalThis as any).chrome = {
      storage: {
        local: {
          get: jest.fn(async (key?: string) =>
            key ? { [key]: store[key] } : { ...store },
          ),
          set: jest.fn(async (patch: Record<string, any>) => {
            Object.assign(store, patch);
          }),
        },
      },
    };
    fetchMock.mockResolvedValue(
      jsonResponse({ data: [{ id: "claude-opus-5-5" }] }),
    );

    const result = await refreshProviderModels({
      provider: "claude",
      apikey: "sk-ant",
    });

    expect(result.models).toEqual(["claude-opus-5-5"]);
    expect(typeof result.updatedAt).toBe("number");
    expect(await loadCachedModels("claude")).toEqual(result);
  });
});

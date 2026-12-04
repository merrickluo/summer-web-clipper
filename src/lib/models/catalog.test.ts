import {
  CLAUDE_MODELS,
  DEFAULT_CLAUDE_MODEL,
  DEFAULT_GEMINI_MODEL,
  GEMINI_MODELS,
  OPENAI_PROVIDERS,
  builtinModelsFor,
  isProviderId,
  providers,
} from "./catalog";

describe("providers", () => {
  test("has an entry for every provider id and nothing else", () => {
    expect(isProviderId("claude")).toBe(true);
    expect(isProviderId("openai")).toBe(true);
    expect(isProviderId("toString")).toBe(false);
    expect(isProviderId("unknown")).toBe(false);
  });

  test("only Claude and Gemini ship a default model", () => {
    expect(providers.claude.defaultModel).toBe(DEFAULT_CLAUDE_MODEL);
    expect(providers.gemini.defaultModel).toBe(DEFAULT_GEMINI_MODEL);
    expect(providers.openai.defaultModel).toBeUndefined();
  });
});

describe("model catalog", () => {
  test("provides updated built-in defaults for Claude and Gemini", () => {
    expect(DEFAULT_CLAUDE_MODEL).toBe("claude-haiku-5-5");
    expect(DEFAULT_GEMINI_MODEL).toBe("gemini-4-hydrogen");
    expect(CLAUDE_MODELS).toEqual([
      "claude-haiku-5-5",
      "claude-sonnet-5-5",
      "claude-opus-5-5",
      "claude-fable-5-2",
    ]);
    expect(GEMINI_MODELS).toEqual([
      "gemini-3.5-flash-lite",
      "gemini-3.8-flash",
      "gemini-4-hydrogen",
      "gemini-4-neon",
      "gemini-4-carbon",
      "gemini-4-argon",
    ]);
  });

  test("provides updated built-in OpenAI-compatible provider presets", () => {
    const byUrl = Object.fromEntries(
      OPENAI_PROVIDERS.map((provider) => [provider.baseurl, provider.models]),
    );

    expect(byUrl["https://api.openai.com"]).toEqual([
      "gpt-6-luna",
      "gpt-6.1-terra",
      "gpt-6.2-sol",
      "gpt-6.2-astra",
    ]);
    expect(byUrl["https://api.groq.com/openai"]).toEqual([
      "openai/gpt-oss-120b",
      "openai/gpt-oss-20b",
      "qwen/qwen3.8-27b",
      "llama-3.3-70b-versatile",
      "llama-3.1-8b-instant",
    ]);
    expect(byUrl["https://api.mistral.ai"]).toEqual([
      "mistral-small-2603",
      "mistral-large-4",
      "mistral-medium-3-5",
    ]);
    expect(byUrl["https://api.deepseek.com"]).toEqual([
      "deepseek-flash",
      "deepseek-v4-pro",
    ]);
    expect(byUrl["https://opencode.ai/inference/go"]).toEqual([
      "glm-5.3-flash",
      "deepseek-v4.1-flash",
      "kimi-k3",
      "qwen3.8-flash",
    ]);
  });

  test("looks up built-in models by provider and normalizes trailing slashes", () => {
    expect(builtinModelsFor("claude")).toEqual(CLAUDE_MODELS);
    expect(builtinModelsFor("gemini")).toEqual(GEMINI_MODELS);
    expect(builtinModelsFor("openai", "https://api.openai.com/")).toEqual([
      "gpt-6-luna",
      "gpt-6.1-terra",
      "gpt-6.2-sol",
      "gpt-6.2-astra",
    ]);
    expect(builtinModelsFor("openai", "https://custom.example.com")).toEqual([]);
  });
});

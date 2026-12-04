export type ModelProviderId = "claude" | "gemini" | "openai";

export interface OpenAIProviderPreset {
  baseurl: string;
  models: string[];
}

export interface ProviderInfo {
  name: string;
  defaultModel?: string;
}

export const CLAUDE_MODELS: string[] = [
  "claude-haiku-5-5",
  "claude-sonnet-5-5",
  "claude-opus-5-5",
  "claude-fable-5-2",
];

export const DEFAULT_CLAUDE_MODEL = CLAUDE_MODELS[0];

export const GEMINI_MODELS: string[] = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-4-hydrogen",
  "gemini-4-neon",
  "gemini-4-carbon",
  "gemini-4-argon",
];

export const DEFAULT_GEMINI_MODEL = "gemini-4-hydrogen";

export const DEFAULT_GEMINI_BASEURL = "https://generativelanguage.googleapis.com";

// Static provider data shared by the content script, which must not pull in
// provider SDKs. Lives here rather than next to the summarizer modules.
export const providers: Record<ModelProviderId, ProviderInfo> = {
  claude: { name: "Claude AI", defaultModel: DEFAULT_CLAUDE_MODEL },
  openai: { name: "OpenAI Compatible" },
  gemini: { name: "Gemini", defaultModel: DEFAULT_GEMINI_MODEL },
};

export const isProviderId = (id: string): id is ModelProviderId =>
  Object.hasOwn(providers, id);

export const OPENAI_PROVIDERS: OpenAIProviderPreset[] = [
  {
    baseurl: "https://api.openai.com",
    models: ["gpt-6-luna", "gpt-6.1-terra", "gpt-6.2-sol", "gpt-6.2-astra"],
  },
  {
    baseurl: "https://api.groq.com/openai",
    models: [
      "openai/gpt-oss-120b",
      "openai/gpt-oss-20b",
      "qwen/qwen3.8-27b",
      "llama-3.3-70b-versatile",
      "llama-3.1-8b-instant",
    ],
  },
  {
    baseurl: "https://api.mistral.ai",
    models: ["mistral-small-2603", "mistral-large-4", "mistral-medium-3-5"],
  },
  {
    baseurl: "https://api.deepseek.com",
    models: ["deepseek-flash", "deepseek-v4-pro"],
  },
  {
    baseurl: "https://opencode.ai/inference/go",
    models: [
      "glm-5.3-flash",
      "deepseek-v4.1-flash",
      "kimi-k3",
      "qwen3.8-flash",
    ],
  },
];

export const normalizeBaseUrl = (baseurl?: string): string => {
  return (baseurl ?? "").trim().replace(/\/+$/, "");
};

export const builtinModelsFor = (
  provider: ModelProviderId,
  baseurl?: string,
): string[] => {
  if (provider === "claude") {
    return CLAUDE_MODELS;
  }

  if (provider === "gemini") {
    return GEMINI_MODELS;
  }

  const normalized = normalizeBaseUrl(baseurl);
  const preset = OPENAI_PROVIDERS.find(
    (entry) => normalizeBaseUrl(entry.baseurl) === normalized,
  );
  return preset ? preset.models : [];
};

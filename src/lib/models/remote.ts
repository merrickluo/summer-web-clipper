import { fetchWithTimeout, readJsonResponse } from "@lib/http";
import {
  DEFAULT_GEMINI_BASEURL,
  ModelProviderId,
  normalizeBaseUrl,
} from "./catalog";

export const MODEL_CACHE_STORAGE_KEY = "modelCache";

export interface FetchModelsParams {
  provider: ModelProviderId;
  apikey?: string;
  baseurl?: string;
}

export interface CachedModelList {
  models: string[];
  updatedAt: number;
}

type ModelCacheMap = Record<string, CachedModelList>;

interface OpenAIModelsResponse {
  data?: Array<{ id?: unknown }>;
}

interface GeminiModelsResponse {
  models?: Array<{
    name?: unknown;
    supportedGenerationMethods?: unknown;
  }>;
}

const dedupeStrings = (items: string[]): string[] => {
  const seen = new Set<string>();
  const out: string[] = [];

  for (const raw of items) {
    const value = raw.trim();
    if (value && !seen.has(value)) {
      seen.add(value);
      out.push(value);
    }
  }

  return out;
};

export const modelCacheKey = (
  provider: ModelProviderId,
  baseurl?: string,
): string => {
  if (provider === "openai") {
    return `openai:${normalizeBaseUrl(baseurl)}`;
  }

  if (provider === "gemini") {
    const normalized = normalizeBaseUrl(baseurl);

    if (normalized && normalized !== DEFAULT_GEMINI_BASEURL) {
      return `gemini:${normalized}`;
    }
  }

  return provider;
};

const fetchClaudeModels = async (apikey?: string): Promise<string[]> => {
  const key = apikey?.trim();
  if (!key) {
    throw new Error("Claude API key not set");
  }

  const response = await fetchWithTimeout(
    "https://api.anthropic.com/v1/models?limit=100",
    {
      method: "GET",
      headers: {
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
    },
    "Claude models",
  );
  const body = await readJsonResponse<OpenAIModelsResponse>(
    response,
    "Claude models",
  );

  return dedupeStrings(
    (body.data ?? [])
      .map((item) => (typeof item?.id === "string" ? item.id : ""))
      .filter(Boolean),
  );
};

const fetchGeminiModels = async (
  apikey?: string,
  baseurl?: string,
): Promise<string[]> => {
  const key = apikey?.trim();
  if (!key) {
    throw new Error("Google API key not set");
  }

  const normalized = normalizeBaseUrl(baseurl) || DEFAULT_GEMINI_BASEURL;
  const response = await fetchWithTimeout(
    `${normalized}/v1beta/models?pageSize=100`,
    {
      method: "GET",
      headers: {
        "x-goog-api-key": key,
      },
    },
    "Gemini models",
  );
  const body = await readJsonResponse<GeminiModelsResponse>(
    response,
    "Gemini models",
  );

  return dedupeStrings(
    (body.models ?? [])
      .filter(
        (item) =>
          Array.isArray(item?.supportedGenerationMethods) &&
          item.supportedGenerationMethods.includes("generateContent"),
      )
      .map((item) =>
        typeof item?.name === "string"
          ? item.name.replace(/^models\//, "")
          : "",
      )
      .filter(Boolean),
  );
};

const fetchOpenAIModels = async (
  baseurl?: string,
  apikey?: string,
): Promise<string[]> => {
  const normalized = normalizeBaseUrl(baseurl);
  if (!normalized) {
    throw new Error("Base URL not set");
  }

  const headers: Record<string, string> = {};
  const key = apikey?.trim();
  if (key) {
    headers.authorization = `Bearer ${key}`;
  }

  const response = await fetchWithTimeout(
    `${normalized}/v1/models`,
    {
      method: "GET",
      headers,
    },
    "OpenAI-compatible models",
  );
  const body = await readJsonResponse<OpenAIModelsResponse>(
    response,
    "OpenAI-compatible models",
  );

  return dedupeStrings(
    (body.data ?? [])
      .map((item) => (typeof item?.id === "string" ? item.id : ""))
      .filter(Boolean),
  );
};

export const fetchProviderModels = async (
  params: FetchModelsParams,
): Promise<string[]> => {
  switch (params.provider) {
    case "claude":
      return fetchClaudeModels(params.apikey);
    case "gemini":
      return fetchGeminiModels(params.apikey, params.baseurl);
    case "openai":
      return fetchOpenAIModels(params.baseurl, params.apikey);
  }
};

const readCacheMap = async (): Promise<ModelCacheMap> => {
  if (typeof chrome === "undefined" || !chrome.storage?.local?.get) {
    return {};
  }

  const stored = await chrome.storage.local.get(MODEL_CACHE_STORAGE_KEY);
  const map = stored?.[MODEL_CACHE_STORAGE_KEY];
  return map && typeof map === "object" ? (map as ModelCacheMap) : {};
};

export const loadCachedModels = async (
  key: string,
): Promise<CachedModelList | undefined> => {
  const map = await readCacheMap();
  const entry = map[key];

  if (!entry || !Array.isArray(entry.models)) {
    return undefined;
  }

  return entry;
};

export const saveCachedModels = async (
  key: string,
  models: string[],
  updatedAt = Date.now(),
): Promise<CachedModelList> => {
  const entry: CachedModelList = { models, updatedAt };

  if (typeof chrome !== "undefined" && chrome.storage?.local?.set) {
    const map = await readCacheMap();
    await chrome.storage.local.set({
      [MODEL_CACHE_STORAGE_KEY]: {
        ...map,
        [key]: entry,
      },
    });
  }

  return entry;
};

export const refreshProviderModels = async (
  params: FetchModelsParams,
): Promise<CachedModelList> => {
  const models = await fetchProviderModels(params);
  const key = modelCacheKey(params.provider, params.baseurl);
  return saveCachedModels(key, models);
};

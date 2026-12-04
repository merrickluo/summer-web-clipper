import type { PublicSettings, Settings } from "@lib/settings";
import {
  DEFAULT_CLAUDE_MODEL,
  DEFAULT_GEMINI_MODEL,
  type ModelProviderId,
} from "@lib/models/catalog";

// Resolved by the background script before calling a summarizer. Fields the
// user may not have configured stay optional; `timeoutMs` is always set.
export interface SummarizerOptions {
  apikey?: string;
  model?: string;
  baseurl?: string;
  language?: string;
  systemPrompt?: string;
  timeoutMs: number;
}

export interface SummaryMeta {
  id: string;
  name: string;
  model?: string;
}

export interface SummaryResult {
  summary: string;
  meta: SummaryMeta;
}

interface ProviderDefault {
  name: string;
  model?: string;
}

export const providerDefaults: Record<string, ProviderDefault> = {
  claude: { name: "Claude AI", model: DEFAULT_CLAUDE_MODEL },
  openai: { name: "OpenAI Compatible" },
  gemini: { name: "Gemini", model: DEFAULT_GEMINI_MODEL },
};

const configuredModel = (model: unknown): string | undefined => {
  if (typeof model !== "string" || model.trim() === "") {
    return undefined;
  }

  return model.trim();
};

export const resolveModel = (
  id: ModelProviderId,
  model?: string,
): string | undefined => configuredModel(model) ?? providerDefaults[id].model;

export const requireModel = (id: ModelProviderId, model?: string): string => {
  const resolved = resolveModel(id, model);

  if (!resolved) {
    throw new Error(`no model configured for ${id}`);
  }

  return resolved;
};

export const summarizerMeta = (
  settings?: Settings | PublicSettings,
): SummaryMeta | undefined => {
  const id = settings?.selectedSummarizer;
  const provider = id ? providerDefaults[id] : undefined;

  if (!id || !provider) {
    return undefined;
  }

  const publicModel =
    "selectedModel" in settings ? configuredModel(settings.selectedModel) : undefined;
  const summarizerModel =
    "summarizers" in settings
      ? configuredModel(settings.summarizers?.[id]?.model)
      : undefined;
  const model = publicModel ?? summarizerModel ?? provider.model;

  return model ? { id, name: provider.name, model } : { id, name: provider.name };
};

export const formatSummaryMeta = (meta?: SummaryMeta): string => {
  if (!meta) {
    return "";
  }

  return meta.model ? `${meta.name} \u00b7 ${meta.model}` : meta.name;
};

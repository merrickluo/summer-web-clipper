import type { PublicSettings, Settings } from "@lib/settings";
import { DEFAULT_CLAUDE_MODEL, DEFAULT_GEMINI_MODEL } from "@lib/models/catalog";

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

const configuredModel = (options: any): string | undefined => {
  const model = options?.model;

  if (typeof model !== "string" || model.trim() === "") {
    return undefined;
  }

  return model.trim();
};

export const resolveModel = (
  id: string,
  options: any,
): string | undefined => {
  return configuredModel(options) ?? providerDefaults[id]?.model;
};

export const requireModel = (
  id: "claude" | "gemini",
  options: any,
): string => {
  const model = resolveModel(id, options);

  if (!model) {
    throw new Error(`no model configured for ${id}`);
  }

  return model;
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
    "selectedModel" in settings ? configuredModel({ model: settings.selectedModel }) : undefined;
  const summarizerModel =
    "summarizers" in settings ? configuredModel(settings.summarizers?.[id]) : undefined;
  const model = publicModel ?? summarizerModel ?? provider.model;

  return model ? { id, name: provider.name, model } : { id, name: provider.name };
};

export const formatSummaryMeta = (meta?: SummaryMeta): string => {
  if (!meta) {
    return "";
  }

  return meta.model ? `${meta.name} \u00b7 ${meta.model}` : meta.name;
};

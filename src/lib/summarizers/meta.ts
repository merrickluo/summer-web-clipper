import type { PublicSettings, Settings } from "@lib/settings";
import { isProviderId, providers } from "@lib/models/catalog";

export interface SummaryMeta {
  id: string;
  name: string;
  model?: string;
}

export interface SummaryResult {
  summary: string;
}

export const configuredModel = (model: unknown): string | undefined => {
  if (typeof model !== "string" || model.trim() === "") {
    return undefined;
  }

  return model.trim();
};

export const summarizerMeta = (
  settings?: Settings | PublicSettings,
): SummaryMeta | undefined => {
  const id = settings?.selectedSummarizer;

  if (!id || !isProviderId(id)) {
    return undefined;
  }

  const provider = providers[id];
  const publicModel =
    "selectedModel" in settings ? configuredModel(settings.selectedModel) : undefined;
  const summarizerModel =
    "summarizers" in settings
      ? configuredModel(settings.summarizers?.[id]?.model)
      : undefined;
  const model = publicModel ?? summarizerModel ?? provider.defaultModel;

  return model ? { id, name: provider.name, model } : { id, name: provider.name };
};

export const formatSummaryMeta = (meta?: SummaryMeta): string => {
  if (!meta) {
    return "";
  }

  return meta.model ? `${meta.name} \u00b7 ${meta.model}` : meta.name;
};

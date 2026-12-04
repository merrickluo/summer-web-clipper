import type { Doc } from "@lib/readbility";
import type { ModelProviderId } from "@lib/models/catalog";

// Resolved by the background script before calling a summarizer. Fields the
// user may not have configured stay optional; `timeoutMs` is always set.
export interface SummarizerOptions {
  apikey?: string;
  model?: string;
  baseurl?: string;
  language?: string;
  systemPrompt?: string;
  wordLimit?: number;
  stream?: boolean;
  timeoutMs: number;
  onChunk?: (delta: string) => void;
  signal?: AbortSignal;
}

export interface Summarizer {
  id: ModelProviderId;
  summarize: (doc: Doc, options: SummarizerOptions) => Promise<string>;
}

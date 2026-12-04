import type { SummaryMeta } from "./summarizers/meta";

export type SummaryState =
  | { type: "no-provider" }
  | { type: "auto-off" }
  | { type: "streaming"; text: string }
  | { type: "error"; message: string; configError: boolean }
  | { type: "summary"; text: string }
  | { type: "loading" };

export interface SummaryStateInput {
  meta?: SummaryMeta;
  auto: boolean;
  isFetched: boolean;
  isFetching: boolean;
  streamingText?: string;
  error?: Error | null;
  data?: { summary: string };
}

const CONFIG_ERROR_PATTERNS = [
  /api key not set/i,
  /not properly configured/i,
  /no model configured/i,
  /no available summarizer/i,
];

export const isConfigError = (message: string): boolean =>
  CONFIG_ERROR_PATTERNS.some((pattern) => pattern.test(message));

export const summaryState = ({
  meta,
  auto,
  isFetched,
  isFetching,
  streamingText,
  error,
  data,
}: SummaryStateInput): SummaryState => {
  if (!meta) {
    return { type: "no-provider" };
  }

  if (!auto && !(isFetched || isFetching)) {
    return { type: "auto-off" };
  }

  if (isFetching && streamingText) {
    return { type: "streaming", text: streamingText };
  }

  if (error?.message) {
    return {
      type: "error",
      message: error.message,
      configError: isConfigError(error.message),
    };
  }

  if (data) {
    return { type: "summary", text: data.summary };
  }

  return { type: "loading" };
};

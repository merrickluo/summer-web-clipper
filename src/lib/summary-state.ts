export type SummaryState =
  | { type: "no-provider" }
  | { type: "auto-off" }
  | { type: "error"; message: string; configError: boolean }
  | { type: "summary"; text: string }
  | { type: "loading" };

export interface SummaryStateInput {
  valid: boolean;
  auto: boolean;
  isFetched: boolean;
  isFetching: boolean;
  error?: { message?: unknown } | null;
  data?: { summary?: string } | null;
}

const CONFIG_ERROR_PATTERNS = [
  /api key not set/i,
  /not properly configured/i,
  /no model configured/i,
  /no available summarizer/i,
];

export const isConfigError = (message: string | undefined): boolean =>
  !!message && CONFIG_ERROR_PATTERNS.some((pattern) => pattern.test(message));

export const summaryState = ({
  valid,
  auto,
  isFetched,
  isFetching,
  error,
  data,
}: SummaryStateInput): SummaryState => {
  if (!valid) {
    return { type: "no-provider" };
  }

  if (!auto && !(isFetched || isFetching)) {
    return { type: "auto-off" };
  }

  if (error?.message) {
    const message = String(error.message);
    return { type: "error", message, configError: isConfigError(message) };
  }

  if (data) {
    return { type: "summary", text: data.summary ?? "" };
  }

  return { type: "loading" };
};

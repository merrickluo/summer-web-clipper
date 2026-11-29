export interface UrlWatcherOptions {
  readUrl: () => string;
  onUrlChange: () => void;
  intervalMs?: number;
  settleMs?: number;
}

const DEFAULT_INTERVAL_MS = 500;
const DEFAULT_SETTLE_MS = 500;

export const watchUrlChanges = ({
  readUrl,
  onUrlChange,
  intervalMs = DEFAULT_INTERVAL_MS,
  settleMs = DEFAULT_SETTLE_MS,
}: UrlWatcherOptions): (() => void) => {
  let lastUrl = readUrl();
  let pending: ReturnType<typeof setTimeout> | undefined;

  const poll = () => {
    const url = readUrl();
    if (url === lastUrl) {
      return;
    }

    lastUrl = url;
    if (pending !== undefined) {
      clearTimeout(pending);
    }
    pending = setTimeout(() => {
      pending = undefined;
      onUrlChange();
    }, settleMs);
  };

  const interval = setInterval(poll, intervalMs);

  return () => {
    clearInterval(interval);
    if (pending !== undefined) {
      clearTimeout(pending);
    }
  };
};

export const COPY_FEEDBACK_MS = 1500;

export type CopyFeedback =
  | { type: "idle" }
  | { type: "copied"; at: number }
  | { type: "error" };

export const resetAfter = (
  feedback: CopyFeedback,
  now: number,
  ttl = COPY_FEEDBACK_MS,
): CopyFeedback =>
  feedback.type === "copied" && now - feedback.at >= ttl
    ? { type: "idle" }
    : feedback;

export const feedbackLabel = (feedback: CopyFeedback): string => {
  switch (feedback.type) {
    case "copied":
      return "Copied";
    case "error":
      return "Copy failed";
    default:
      return "Copy";
  }
};

const defaultCopyWriter = async (text: string): Promise<void> => {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text);
  }

  if (typeof document !== "undefined" && document.body) {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();

    try {
      if (document.execCommand("copy")) {
        return;
      }
    } finally {
      textarea.remove();
    }
  }

  throw new Error("Clipboard API is not available");
};

export const copyText = (
  text: string,
  write: (text: string) => Promise<void> = defaultCopyWriter,
): Promise<void> => write(text);

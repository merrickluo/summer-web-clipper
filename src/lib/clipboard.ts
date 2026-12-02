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

export const copyText = (
  text: string,
  write: (text: string) => Promise<void> = (t) =>
    navigator.clipboard.writeText(t),
): Promise<void> => write(text);

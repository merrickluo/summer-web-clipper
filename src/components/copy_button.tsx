import { useEffect, useState } from "react";
import { BiCheck, BiCopy, BiError } from "react-icons/bi";

import {
  COPY_FEEDBACK_MS,
  copyText,
  feedbackLabel,
  resetAfter,
  type CopyFeedback,
} from "@lib/clipboard";

const CopyButton = ({ text }: { text?: string }) => {
  const [feedback, setFeedback] = useState<CopyFeedback>({ type: "idle" });
  const disabled = !text;

  useEffect(() => {
    if (feedback.type !== "copied") {
      return;
    }

    const remaining = Math.max(
      0,
      COPY_FEEDBACK_MS - (Date.now() - feedback.at),
    );
    const timer = setTimeout(
      () => setFeedback((current) => resetAfter(current, Date.now())),
      remaining,
    );

    return () => clearTimeout(timer);
  }, [feedback]);

  const handleCopy = () => {
    if (!text) {
      return;
    }

    copyText(text).then(
      () => setFeedback({ type: "copied", at: Date.now() }),
      () => setFeedback({ type: "error" }),
    );
  };

  const Icon =
    feedback.type === "copied"
      ? BiCheck
      : feedback.type === "error"
        ? BiError
        : BiCopy;
  const label = feedbackLabel(feedback);

  return (
    <button
      type="button"
      aria-label="Copy summary"
      title={label}
      disabled={disabled}
      onClick={handleCopy}
      className={`inline-flex items-center justify-center p-1 rounded-md bg-transparent border-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:text-blue-400 dark:focus-visible:ring-blue-400 ${
        feedback.type === "error"
          ? "text-red-600 dark:text-red-400"
          : feedback.type === "copied"
            ? "text-green-600 dark:text-green-400"
            : ""
      }`}
    >
      <Icon className="w-6 h-6" />
    </button>
  );
};

export default CopyButton;

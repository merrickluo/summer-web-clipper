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
      className={`swc:inline-flex swc:items-center swc:gap-1 swc:px-2 swc:py-1 swc:rounded-md swc:bg-transparent swc:border-0 swc:text-sm swc:cursor-pointer swc:disabled:cursor-not-allowed swc:disabled:opacity-50 swc:hover:text-blue-600 swc:focus-visible:outline-none swc:focus-visible:ring-2 swc:focus-visible:ring-blue-500 ${
        feedback.type === "error" ? "swc:text-red-600" : ""
      }`}
    >
      <Icon className="swc:w-4 swc:h-4" />
      {label}
    </button>
  );
};

export default CopyButton;

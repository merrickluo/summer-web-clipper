interface SaveStatusProps {
  saving: boolean;
  saved: boolean;
  error: boolean;
}

export const SaveStatus = ({ saving, saved, error }: SaveStatusProps) => {
  const text = saving
    ? "Saving…"
    : error
      ? "Save failed"
      : saved
        ? "Saved"
        : "";

  const tone = error
    ? "bg-error/10 text-error border-error/30"
    : saved
      ? "bg-success/10 text-success border-success/30"
      : saving
        ? "bg-base-200 text-muted border-base-300"
        : "";

  return (
    <span
      role="status"
      aria-live="polite"
      className={
        text
          ? `inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border shrink-0 ${tone}`
          : "text-xs text-muted"
      }
    >
      {text}
    </span>
  );
};

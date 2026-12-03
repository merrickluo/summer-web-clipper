import { useEffect, useMemo, useRef, useState } from "react";
import { SettingsFormProps } from "@components/types";
import {
  loadSettings,
  Settings,
  SettingsAction,
  updateSettings,
} from "@lib/settings";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createDebouncedQueue } from "@lib/debounce";

const SAVE_DEBOUNCE_MS = 500;
const SAVED_STATUS_MS = 2000;

interface SettingWrapperProps {
  title: string;
  description?: string;
  Content: React.FC<SettingsFormProps>;
}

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

const SettingWrapper = ({
  title,
  description,
  Content,
}: SettingWrapperProps) => {
  const queryClient = useQueryClient();
  const { isLoading, data } = useQuery<Settings>({
    queryKey: ["settings"],
    queryFn: loadSettings,
  });

  const [savedCount, setSavedCount] = useState(0);
  const [showSaved, setShowSaved] = useState(false);

  const { mutate, isPending, isError } = useMutation({
    mutationFn: async (actions: SettingsAction[]) => {
      let current = queryClient.getQueryData<Settings>(["settings"]);
      if (!current) {
        return current;
      }

      for (const action of actions) {
        current = await updateSettings(current, action);
      }

      return current;
    },
    onSuccess: (newData) => {
      if (newData) {
        queryClient.setQueryData(["settings"], newData);
      }
      setSavedCount((count) => count + 1);
    },
  });

  const mutateRef = useRef(mutate);
  mutateRef.current = mutate;

  const queue = useMemo(
    () =>
      createDebouncedQueue<SettingsAction>(
        (actions) => mutateRef.current(actions),
        SAVE_DEBOUNCE_MS,
      ),
    [],
  );

  useEffect(() => {
    return () => queue.flush();
  }, [queue]);

  useEffect(() => {
    if (savedCount === 0) {
      return;
    }

    setShowSaved(true);
    const timeout = setTimeout(() => setShowSaved(false), SAVED_STATUS_MS);
    return () => clearTimeout(timeout);
  }, [savedCount]);

  if (isLoading || !data) {
    return (
      <div className="bg-base-100 border border-base-300 rounded-xl p-6 text-sm text-muted">
        Loading Settings
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          {description && (
            <p className="text-sm text-muted mt-1">{description}</p>
          )}
        </div>
        <SaveStatus saving={isPending} saved={showSaved} error={isError} />
      </div>
      <Content settings={data} dispatch={queue.enqueue} />
    </div>
  );
};

export default SettingWrapper;

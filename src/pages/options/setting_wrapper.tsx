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

  return (
    <span
      role="status"
      aria-live="polite"
      className="text-sm text-muted"
    >
      {text}
    </span>
  );
};

const SettingWrapper = ({ title, Content }: SettingWrapperProps) => {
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
    return <div>Loading Settings</div>;
  }

  return (
    <div className="flex flex-col my-2">
      <div className="flex flex-row items-baseline justify-between pb-2 mb-2">
        <h1 className="font-bold text-2xl">{title}</h1>
        <SaveStatus saving={isPending} saved={showSaved} error={isError} />
      </div>
      <Content settings={data} dispatch={queue.enqueue} />
    </div>
  );
};

export default SettingWrapper;

import { createContext, ReactNode, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { createDebouncedQueue } from "@lib/debounce";
import {
  loadSettings,
  Settings,
  SettingsAction,
  updateSettings,
} from "@lib/settings";

const SAVE_DEBOUNCE_MS = 500;
const SAVED_STATUS_MS = 2000;

interface SettingsContextValue {
  settings?: Settings;
  dispatch: (action: SettingsAction) => void;
  saving: boolean;
  saved: boolean;
  error: boolean;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error("useSettings must be used inside SettingsProvider");
  }
  return context;
};

export const SettingsProvider = ({ children }: { children: ReactNode }) => {
  const queryClient = useQueryClient();
  const { data } = useQuery<Settings>({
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

  const value = useMemo<SettingsContextValue>(
    () => ({
      settings: data,
      dispatch: queue.enqueue,
      saving: isPending,
      saved: showSaved,
      error: isError,
    }),
    [data, queue, isPending, showSaved, isError],
  );

  return (
    <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
  );
};

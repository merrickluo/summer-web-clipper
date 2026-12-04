import { SettingsFormProps } from "@components/types";
import { FormField, SettingsCard } from "@components/settings/settings_layout";
import { providers } from "@lib/models/catalog";
import { availableSummarizers, findSummarizer } from "@lib/summarizers";
import { DEFAULT_SYSTEM_PROMPT_TEMPLATE } from "@lib/summarizers/utils";
import { SyntheticEvent, useCallback, useMemo, useState } from "react";
import { summarizerSettings } from "./summarizers";

const SummarySettings = ({ settings, dispatch }: SettingsFormProps) => {
  const selected = useMemo(
    () => findSummarizer(settings.selectedSummarizer),
    [settings],
  );
  const SettingsComp = selected ? summarizerSettings[selected.id] : undefined;
  const [prompt, setPrompt] = useState(
    settings.general?.systemPrompt ?? DEFAULT_SYSTEM_PROMPT_TEMPLATE,
  );

  const handleSelectSummarizer = useCallback(
    (event: SyntheticEvent<HTMLSelectElement>) => {
      dispatch({
        type: "summarizers/select",
        payload: event.currentTarget.value,
      });
    },
    [dispatch],
  );

  const handleChangePrompt = useCallback(
    (event: SyntheticEvent<HTMLTextAreaElement>) => {
      const value = event.currentTarget.value;
      setPrompt(value);
      dispatch({
        type: "general/setSystemPrompt",
        payload: value,
      });
    },
    [dispatch],
  );

  const restoreDefaultPrompt = useCallback(() => {
    setPrompt(DEFAULT_SYSTEM_PROMPT_TEMPLATE);
    dispatch({
      type: "general/setSystemPrompt",
      payload: DEFAULT_SYSTEM_PROMPT_TEMPLATE,
    });
  }, [dispatch]);

  return (
    <div className="flex flex-col gap-5">
      <SettingsCard
        title="AI Provider"
        description="Credentials are stored locally in your browser."
      >
        <div className="flex flex-col gap-5">
          <FormField label="Provider" htmlFor="summarizers">
            <select
              id="summarizers"
              className="select w-full"
              onChange={handleSelectSummarizer}
              defaultValue={selected?.id}
            >
              <option key="empty" value="">
                Select provider
              </option>
              {availableSummarizers.map(({ id }) => (
                <option key={id} value={id}>
                  {providers[id].name}
                </option>
              ))}
            </select>
          </FormField>

          {SettingsComp && (
            <div className="pt-5 border-t border-base-300/70">
              <SettingsComp settings={settings} dispatch={dispatch} />
            </div>
          )}
        </div>
      </SettingsCard>

      <SettingsCard
        title="System Prompt"
        description="Applies to all providers. Leave blank to use the built-in default."
        action={
          <button
            type="button"
            className="btn btn-sm"
            onClick={restoreDefaultPrompt}
          >
            Restore default
          </button>
        }
      >
        <div className="flex flex-col gap-2">
          <textarea
            id="system-prompt"
            aria-label="System prompt"
            className="textarea w-full font-mono text-sm"
            rows={14}
            value={prompt}
            onChange={handleChangePrompt}
          />
          <p className="text-xs text-muted">
            Use <code className="font-mono">{`{{language}}`}</code> where the
            summary language should appear.
          </p>
        </div>
      </SettingsCard>
    </div>
  );
};

export default SummarySettings;

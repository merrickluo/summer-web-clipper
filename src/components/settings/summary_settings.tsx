import { SettingsFormProps } from "@components/types";
import { availableSummarizers, selectedSummarizer } from "@lib/summarizers";
import { DEFAULT_SYSTEM_PROMPT_TEMPLATE } from "@lib/summarizers/utils";
import { SyntheticEvent, useCallback, useMemo, useState } from "react";

const SummarySettings = ({ settings, dispatch }: SettingsFormProps) => {
  const selected = useMemo(() => selectedSummarizer(settings), [settings]);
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
    <div>
      <fieldset className="fieldset w-full">
        <label className="select w-full">
          <span className="label">Provider</span>
          <select
            id="summarizers"
            onChange={handleSelectSummarizer}
            defaultValue={selected?.id}
          >
            <option key="empty" value="">
              Select provider
            </option>
            {availableSummarizers.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </fieldset>
      {selected && (
        <selected.SettingsComp settings={settings} dispatch={dispatch} />
      )}

      <fieldset className="fieldset mt-6">
        <legend className="fieldset-legend text-muted">System Prompt</legend>
        <p className="text-sm text-muted mb-2">
          Applies to all providers. Use <code>{`{{language}}`}</code> where the
          summary language should appear. Leave blank to use the built-in
          default.
        </p>
        <textarea
          id="system-prompt"
          aria-label="System prompt"
          className="textarea w-full font-mono text-sm"
          rows={14}
          value={prompt}
          onChange={handleChangePrompt}
        />
        <div className="flex justify-end mt-2">
          <button
            type="button"
            className="btn btn-sm"
            onClick={restoreDefaultPrompt}
          >
            Restore default
          </button>
        </div>
      </fieldset>
    </div>
  );
};

export default SummarySettings;

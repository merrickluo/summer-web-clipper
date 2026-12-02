import { SettingsFormProps } from "@src/components/types";
import { SyntheticEvent } from "react";

const ClaudeSettings = ({ settings, dispatch }: SettingsFormProps) => {
  const { summarizers: { claude = {} } = {} } = settings;

  const handleSetApikey = (event: SyntheticEvent<HTMLInputElement>) => {
    dispatch({
      type: "summarizers/claude/setApikey",
      payload: event.currentTarget.value,
    });
  };

  const handleSetClaudeModel = (event: SyntheticEvent<HTMLSelectElement>) => {
    dispatch({
      type: "summarizers/claude/setClaudeModel",
      payload: event.currentTarget.value,
    });
  };

  return (
    <fieldset className="fieldset mt-3">
      <legend className="fieldset-legend text-muted">
        Claude AI
      </legend>

      <label className="floating-label mt-4">
        <span>API Key</span>
        <input
          type="password"
          id="apikey"
          className="input w-full"
          onChange={handleSetApikey}
          defaultValue={claude.apikey || ""}
        />
      </label>
      <label className="floating-label mt-4">
        <span>Model</span>
        <select
          defaultValue={claude.model}
          onChange={handleSetClaudeModel}
          className="select select-bordered w-full"
        >
          {[
            "claude-haiku-4-5-20251001",
            "claude-sonnet-5",
            "claude-opus-5",
          ].map((model) => (
            <option key={model} value={model}>
              {model}
            </option>
          ))}
        </select>
      </label>

      <p className="text-sm text-gray-500 mt-2">
        <span>Find your API Key in the</span>
        <a
          className="underline hover:text-blue-600 ml-1"
          href="https://console.anthropic.com/account/keys"
          target="_blank"
        >
          Anthropic Dashboard
        </a>
        <span>.</span>
      </p>
    </fieldset>
  );
};

export default ClaudeSettings;

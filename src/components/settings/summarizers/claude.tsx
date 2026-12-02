import { SettingsFormProps } from "@src/components/types";
import { CLAUDE_MODELS, DEFAULT_CLAUDE_MODEL } from "@lib/models/catalog";
import { SyntheticEvent, useState } from "react";
import { ModelInput } from "./model_input";

const ClaudeSettings = ({ settings, dispatch }: SettingsFormProps) => {
  const { summarizers: { claude = {} } = {} } = settings;
  const [apikey, setApikey] = useState<string>(claude.apikey || "");

  const handleSetApikey = (event: SyntheticEvent<HTMLInputElement>) => {
    const value = event.currentTarget.value;
    setApikey(value);
    dispatch({
      type: "summarizers/claude/setApikey",
      payload: value,
    });
  };

  const handleSetClaudeModel = (model: string) => {
    dispatch({
      type: "summarizers/claude/setClaudeModel",
      payload: model,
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
      <ModelInput
        provider="claude"
        listId="claude-model-options"
        defaultValue={claude.model || DEFAULT_CLAUDE_MODEL}
        builtinModels={CLAUDE_MODELS}
        apikey={apikey}
        onChange={handleSetClaudeModel}
      />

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

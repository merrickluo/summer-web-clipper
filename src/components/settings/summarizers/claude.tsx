import { SettingsFormProps } from "@src/components/types";
import { FormField } from "@components/settings/settings_layout";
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
    <div className="flex flex-col gap-4">
      <FormField
        label="API Key"
        htmlFor="claude-apikey"
        hint={
          <>
            Find your API key in the{" "}
            <a
              className="link link-hover underline"
              href="https://console.anthropic.com/account/keys"
              target="_blank"
              rel="noreferrer"
            >
              Anthropic Dashboard
            </a>
            .
          </>
        }
      >
        <input
          type="password"
          id="claude-apikey"
          className="input w-full"
          onChange={handleSetApikey}
          defaultValue={claude.apikey || ""}
        />
      </FormField>

      <ModelInput
        provider="claude"
        listId="claude-model-options"
        defaultValue={claude.model || DEFAULT_CLAUDE_MODEL}
        builtinModels={CLAUDE_MODELS}
        apikey={apikey}
        onChange={handleSetClaudeModel}
      />
    </div>
  );
};

export default ClaudeSettings;

import { SettingsFormProps } from "@src/components/types";
import { FormField } from "@components/settings/settings_layout";
import { useMemo, useState } from "react";
import { builtinModelsFor, OPENAI_PROVIDERS } from "@lib/models/catalog";
import { ModelInput } from "./model_input";

const OpenAISettings = ({ settings, dispatch }: SettingsFormProps) => {
  const { summarizers: { openai = {} } = {} } = settings;
  const [baseurl, setBaseurl] = useState<string>(openai.baseurl || "");
  const [apikey, setApikey] = useState<string>(openai.apikey || "");

  const builtinModels = useMemo(
    () => builtinModelsFor("openai", baseurl),
    [baseurl],
  );

  const updateOpenAI = (payload: Record<string, string | boolean>) => {
    dispatch({ type: "summarizers/openai/update", payload });
  };

  return (
    <div className="flex flex-col gap-4">
      <FormField label="API Key" htmlFor="openai-apikey">
        <input
          type="password"
          id="openai-apikey"
          onChange={(event) => {
            const value = event.currentTarget.value;
            setApikey(value);
            updateOpenAI({ apikey: value });
          }}
          className="input w-full"
          defaultValue={openai.apikey || ""}
        />
      </FormField>

      <FormField label="Base URL" htmlFor="openai-baseurl">
        <input
          id="openai-baseurl"
          type="text"
          placeholder="https://api.openai.com"
          defaultValue={openai.baseurl}
          onChange={(event) => {
            const value = event.currentTarget.value;
            setBaseurl(value);
            updateOpenAI({ baseurl: value });
          }}
          className="input w-full"
          list="baseurl-options"
          autoComplete="off"
        />
        <datalist id="baseurl-options">
          {OPENAI_PROVIDERS.map((p) => (
            <option key={p.baseurl} value={p.baseurl} />
          ))}
        </datalist>
      </FormField>

      <ModelInput
        provider="openai"
        listId="openai-model-options"
        defaultValue={openai.model}
        builtinModels={builtinModels}
        apikey={apikey}
        baseurl={baseurl}
        onChange={(model) => updateOpenAI({ model })}
      />
    </div>
  );
};

export default OpenAISettings;

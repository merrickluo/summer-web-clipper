import { SettingsFormProps } from "@src/components/types";
import { FormField } from "@components/settings/settings_layout";
import {
  DEFAULT_GEMINI_BASEURL,
  DEFAULT_GEMINI_MODEL,
  GEMINI_MODELS,
} from "@lib/models/catalog";
import { SyntheticEvent, useState } from "react";
import { ModelInput } from "./model_input";

const GeminiSettings = ({ settings, dispatch }: SettingsFormProps) => {
  const { summarizers: { gemini = {} } = {} } = settings;
  const [apikey, setApikey] = useState<string>(gemini.apikey || "");
  const [baseurl, setBaseurl] = useState<string>(
    gemini.baseurl || DEFAULT_GEMINI_BASEURL,
  );

  const handleSetApikey = (event: SyntheticEvent<HTMLInputElement>) => {
    const value = event.currentTarget.value;
    setApikey(value);
    dispatch({
      type: "summarizers/gemini/setApikey",
      payload: value,
    });
  };

  const handleSetGeminiModel = (model: string) => {
    dispatch({
      type: "summarizers/gemini/setGeminiModel",
      payload: model,
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <FormField
        label="API Key"
        htmlFor="gemini-apikey"
        hint={
          <>
            Find your API key in{" "}
            <a
              className="link link-hover underline"
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noreferrer"
            >
              Google AI Studio
            </a>
            .
          </>
        }
      >
        <input
          type="password"
          id="gemini-apikey"
          onChange={handleSetApikey}
          className="input w-full"
          defaultValue={gemini.apikey || ""}
        />
      </FormField>

      <FormField label="Base URL" htmlFor="gemini-baseurl">
        <input
          id="gemini-baseurl"
          type="text"
          placeholder={DEFAULT_GEMINI_BASEURL}
          defaultValue={baseurl}
          onChange={(event) => {
            const value = event.currentTarget.value || DEFAULT_GEMINI_BASEURL;
            setBaseurl(value);
            dispatch({
              type: "summarizers/gemini/setBaseurl",
              payload: value,
            });
          }}
          className="input w-full"
          list="gemini-baseurl-options"
          autoComplete="off"
        />
        <datalist id="gemini-baseurl-options">
          <option key={DEFAULT_GEMINI_BASEURL} value={DEFAULT_GEMINI_BASEURL} />
        </datalist>
      </FormField>

      <ModelInput
        provider="gemini"
        listId="gemini-model-options"
        defaultValue={gemini.model || DEFAULT_GEMINI_MODEL}
        builtinModels={GEMINI_MODELS}
        apikey={apikey}
        baseurl={baseurl}
        onChange={handleSetGeminiModel}
      />
    </div>
  );
};

export default GeminiSettings;

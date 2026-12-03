import { SettingsFormProps } from "@src/components/types";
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
    <fieldset className="fieldset mt-2">
      <legend className="fieldset-legend text-muted">Gemini</legend>

      <label className="floating-label mt-4">
        <span>API Key</span>

        <input
          type="password"
          id="apikey"
          onChange={handleSetApikey}
          className="block p-2.5 w-full text-sm text-gray-900 bg-gray-50 rounded-lg border border-gray-300 focus:ring-blue-500 focus:border-blue-500"
          defaultValue={gemini.apikey || ""}
        ></input>
      </label>

      <label className="floating-label mt-4">
        <span>Base URL</span>
        <input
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
      </label>

      <ModelInput
        provider="gemini"
        listId="gemini-model-options"
        defaultValue={gemini.model || DEFAULT_GEMINI_MODEL}
        builtinModels={GEMINI_MODELS}
        apikey={apikey}
        baseurl={baseurl}
        onChange={handleSetGeminiModel}
      />

      <p className="text-sm text-gray-500 mt-2">
        <span>Find your API Key in the</span>
        <a
          className="underline hover:text-blue-600 ml-1"
          href="https://aistudio.google.com/app/apikey"
          target="_blank"
        >
          Google AI Studio
        </a>
        <span>.</span>
      </p>
    </fieldset>
  );
};

export default GeminiSettings;

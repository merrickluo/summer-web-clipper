import { SettingsFormProps } from "@src/components/types";
import { useMemo, useState } from "react";
import ISO6391 from "iso-639-1";
import { topLanguages } from "@lib/languages";
import { builtinModelsFor, OPENAI_PROVIDERS } from "@lib/models/catalog";
import { ModelInput } from "./model_input";

const serviceTiers = [
  { label: "Omit", value: "" },
  { label: "Flex", value: "flex" },
  { label: "Priority", value: "priority" },
];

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
    <fieldset className="fieldset mt-2">
      <legend className="fieldset-legend text-muted">
        OpenAI Compatible
      </legend>

      <label className="floating-label mt-4">
        <span>Summary Language</span>
        <select
          defaultValue={openai.language}
          onChange={(event) =>
            updateOpenAI({ language: event.currentTarget.value })
          }
          className="select select-bordered w-full"
        >
          <option value="">Follow article</option>
          {topLanguages.map((code) => (
            <option key={code} value={code}>
              {ISO6391.getNativeName(code)}
            </option>
          ))}
        </select>
      </label>

      <label className="floating-label mt-4">
        <span>Base URL</span>
        <input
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
      </label>

      <ModelInput
        provider="openai"
        listId="openai-model-options"
        defaultValue={openai.model}
        builtinModels={builtinModels}
        apikey={apikey}
        baseurl={baseurl}
        onChange={(model) => updateOpenAI({ model })}
      />

      <label className="floating-label mt-4">
        <span>API Key</span>
        <input
          type="password"
          id="apikey"
          onChange={(event) => {
            const value = event.currentTarget.value;
            setApikey(value);
            updateOpenAI({ apikey: value });
          }}
          className="input w-full"
          defaultValue={openai.apikey || ""}
        ></input>

        <p className="text-sm text-gray-500 mt-2">
          <span>Find your API Key in the</span>
          <a
            className="underline hover:text-blue-600 ml-1"
            href="https://platform.openai.com/account/api-keys"
            target="_blank"
          >
            OpenAI Account Settings
          </a>{" "}
          or
          <a
            className="underline hover:text-blue-600 ml-1"
            href="https://console.groq.com/keys"
            target="_blank"
          >
            Groq Dashboard
          </a>{" "}
          or
          <a
            className="underline hover:text-blue-600 ml-1"
            href="https://console.mistral.ai/api-keys/"
            target="_blank"
          >
            Mistral Console
          </a>
          <span>.</span>
        </p>
      </label>

      <div className="mt-4">
        <span className="label">Service Tier</span>
        <div className="join">
          {serviceTiers.map(({ label, value }) => (
            <input
              key={label}
              type="radio"
              name="service-tier"
              value={value}
              aria-label={label}
              className="join-item btn"
              defaultChecked={(openai.serviceTier || "") === value}
              onChange={(event) =>
                updateOpenAI({ serviceTier: event.currentTarget.value })
              }
            />
          ))}
        </div>
      </div>

      <label className="label cursor-pointer mt-4">
        <input
          type="checkbox"
          className="checkbox"
          defaultChecked={!!openai.lowVerbosity}
          onChange={(event) =>
            updateOpenAI({ lowVerbosity: event.currentTarget.checked })
          }
        />
        <span className="text-base">Lower output verbosity</span>
      </label>
    </fieldset>
  );
};

export default OpenAISettings;

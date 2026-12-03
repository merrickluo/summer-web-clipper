import { SyntheticEvent, useMemo } from "react";
import ISO6391 from "iso-639-1";

import { SettingsFormProps } from "@components/types";
import { platformShortcut } from "@lib/shortcut";
import { topLanguages } from "@lib/languages";
import { DEFAULT_TIMEOUT_SECONDS } from "@lib/settings";

const GeneralSettings = ({ settings, dispatch }: SettingsFormProps) => {
  const { general } = settings;
  const shortcut = useMemo(
    () => platformShortcut(globalThis.navigator?.userAgent ?? ""),
    [],
  );

  const handleChangeAutoSummary = (event: SyntheticEvent<HTMLInputElement>) => {
    dispatch({
      type: "general/setAutoSummary",
      payload: event.currentTarget.checked,
    });
  };

  return (
    <fieldset className="fieldset">
      <label className="label cursor-pointer">
        <input
          type="checkbox"
          className="toggle"
          defaultChecked={!!general?.autoSummary}
          onChange={handleChangeAutoSummary}
        />
        <span className="text-base">Auto Generate Summary on Open</span>
      </label>

      <label className="floating-label mt-4">
        <span>Summary Language</span>
        <select
          defaultValue={general?.language}
          onChange={(event) =>
            dispatch({
              type: "general/setLanguage",
              payload: event.currentTarget.value,
            })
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
        <span>Timeout (seconds)</span>
        <input
          type="text"
          inputMode="numeric"
          placeholder={String(DEFAULT_TIMEOUT_SECONDS)}
          defaultValue={general?.timeout || DEFAULT_TIMEOUT_SECONDS}
          onChange={(event) =>
            dispatch({
              type: "general/setTimeout",
              payload:
                Number(event.currentTarget.value) || DEFAULT_TIMEOUT_SECONDS,
            })
          }
          className="input w-full"
        />
      </label>

      <div className="flex items-center justify-between mt-4">
        <span className="text-base">Keyboard shortcut</span>
        <kbd className="text-sm font-mono border border-gray-300 rounded-md px-2 py-1 bg-gray-100">
          {shortcut}
        </kbd>
      </div>
    </fieldset>
  );
};

export default GeneralSettings;

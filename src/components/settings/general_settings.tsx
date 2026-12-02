import { SyntheticEvent, useMemo } from "react";

import { SettingsFormProps } from "@components/types";
import { platformShortcut } from "@lib/shortcut";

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

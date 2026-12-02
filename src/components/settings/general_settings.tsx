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
    <fieldset className="swc:fieldset">
      <label className="swc:label swc:cursor-pointer">
        <input
          type="checkbox"
          className="swc:toggle"
          defaultChecked={!!general?.autoSummary}
          onChange={handleChangeAutoSummary}
        />
        <span className="swc:text-base">Auto Generate Summary on Open</span>
      </label>
      <div className="swc:flex swc:items-center swc:justify-between swc:mt-4">
        <span className="swc:text-base">Keyboard shortcut</span>
        <kbd className="swc:text-sm swc:font-mono swc:border swc:border-gray-300 swc:rounded-md swc:px-2 swc:py-1 swc:bg-gray-100">
          {shortcut}
        </kbd>
      </div>
    </fieldset>
  );
};

export default GeneralSettings;

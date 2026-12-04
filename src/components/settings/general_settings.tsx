import { SyntheticEvent, useMemo } from "react";
import ISO6391 from "iso-639-1";

import { SettingsFormProps } from "@components/types";
import { SettingRow, SettingsCard } from "@components/settings/settings_layout";
import { platformShortcut } from "@lib/shortcut";
import { topLanguages } from "@lib/languages";
import { DEFAULT_TIMEOUT_SECONDS } from "@lib/settings";
import {
  parseSummaryWordLimit,
  resolveSummaryWordLimit,
  SUMMARY_WORD_LIMIT,
} from "@lib/summarizers/utils";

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
    <div className="flex flex-col gap-5">
      <SettingsCard title="Summarization">
        <div className="divide-y divide-base-300/70">
          <SettingRow
            label="Auto Generate Summary on Open"
            description="Start summarizing as soon as you open the clipper overlay."
            htmlFor="auto-summary"
          >
            <input
              id="auto-summary"
              type="checkbox"
              className="toggle toggle-primary"
              defaultChecked={!!general?.autoSummary}
              onChange={handleChangeAutoSummary}
            />
          </SettingRow>

          <SettingRow
            label="Stream Response"
            description="Display summary text incrementally as the provider generates it."
            htmlFor="stream-response"
          >
            <input
              id="stream-response"
              type="checkbox"
              className="toggle toggle-primary"
              defaultChecked={Boolean(general?.stream)}
              onChange={(event) =>
                dispatch({
                  type: "general/setStream",
                  payload: event.currentTarget.checked,
                })
              }
            />
          </SettingRow>

          <SettingRow
            label="Summary Language"
            description="Output language for generated summaries."
            htmlFor="summary-language"
          >
            <select
              id="summary-language"
              defaultValue={general?.language}
              onChange={(event) =>
                dispatch({
                  type: "general/setLanguage",
                  payload: event.currentTarget.value,
                })
              }
              className="select select-sm w-full sm:w-52"
            >
              <option value="">Follow article</option>
              {topLanguages.map((code) => (
                <option key={code} value={code}>
                  {ISO6391.getNativeName(code)}
                </option>
              ))}
            </select>
          </SettingRow>

          <SettingRow
            label="Timeout"
            description="Maximum wait time for AI provider requests."
            htmlFor="request-timeout"
          >
            <div className="flex items-center gap-2">
              <input
                id="request-timeout"
                type="text"
                inputMode="numeric"
                placeholder={String(DEFAULT_TIMEOUT_SECONDS)}
                defaultValue={general?.timeout || DEFAULT_TIMEOUT_SECONDS}
                onChange={(event) =>
                  dispatch({
                    type: "general/setTimeout",
                    payload:
                      Number(event.currentTarget.value) ||
                      DEFAULT_TIMEOUT_SECONDS,
                  })
                }
                className="input input-sm w-24 text-right font-mono"
              />
              <span className="text-xs text-muted w-10">sec</span>
            </div>
          </SettingRow>

          <SettingRow
            label="Input Word Limit"
            description="Maximum words sent to the AI provider. Set to 0 for no limit."
            htmlFor="summary-word-limit"
          >
            <div className="flex items-center gap-2">
              <input
                id="summary-word-limit"
                type="text"
                inputMode="numeric"
                placeholder={String(SUMMARY_WORD_LIMIT)}
                defaultValue={resolveSummaryWordLimit(general?.wordLimit)}
                onChange={(event) =>
                  dispatch({
                    type: "general/setWordLimit",
                    payload: parseSummaryWordLimit(event.currentTarget.value),
                  })
                }
                className="input input-sm w-24 text-right font-mono"
              />
              <span className="text-xs text-muted w-10">words</span>
            </div>
          </SettingRow>
        </div>
      </SettingsCard>

      <SettingsCard title="Shortcuts">
        <SettingRow
          label="Keyboard shortcut"
          description="Toggle the Summer Web Clipper overlay on any page."
        >
          <kbd className="kbd kbd-sm font-mono">{shortcut}</kbd>
        </SettingRow>
      </SettingsCard>
    </div>
  );
};

export default GeneralSettings;

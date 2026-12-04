import { FormField, SettingRow } from "@components/settings/settings_layout";
import { SettingsFormProps } from "@components/types";
import {
  DEFAULT_NOTE_NAME,
  DEFAULT_NOTE_TEMPLATE,
  OBSIDIAN_TEMPLATE_VARIABLES,
  ObsidianSettings as ObsidianExporterSettings,
  ObsidianWriteMode,
} from "@lib/obsidian";

const ObsidianSettings = ({ settings, dispatch }: SettingsFormProps) => {
  const obsidian = (settings.exporters?.obsidian ??
    {}) as ObsidianExporterSettings;

  const update = (payload: Partial<ObsidianExporterSettings>) =>
    dispatch({ type: "exporters/obsidian/update", payload });

  const useClipboard = obsidian.useClipboard ?? true;
  const mode: ObsidianWriteMode = obsidian.mode ?? "create";

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField
          label="Vault"
          htmlFor="obsidian-vault"
          hint="Leave blank to use the active vault."
        >
          <input
            id="obsidian-vault"
            type="text"
            className="input w-full"
            placeholder="Active vault"
            defaultValue={obsidian.vault ?? ""}
            onChange={(event) => update({ vault: event.currentTarget.value })}
          />
        </FormField>

        <FormField
          label="Folder"
          htmlFor="obsidian-folder"
          hint="Vault-relative folder path. Leave blank for default folder."
        >
          <input
            id="obsidian-folder"
            type="text"
            className="input w-full"
            placeholder="Clippings"
            defaultValue={obsidian.folder ?? ""}
            onChange={(event) => update({ folder: event.currentTarget.value })}
          />
        </FormField>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField
          label="Note Name"
          htmlFor="obsidian-note-name"
          hint="Supports template variables. Invalid filename characters are stripped."
        >
          <input
            id="obsidian-note-name"
            type="text"
            className="input w-full font-mono text-xs"
            placeholder={DEFAULT_NOTE_NAME}
            defaultValue={obsidian.noteName ?? ""}
            onChange={(event) =>
              update({ noteName: event.currentTarget.value })
            }
          />
        </FormField>

        <FormField label="When Note Exists" htmlFor="obsidian-mode">
          <select
            id="obsidian-mode"
            className="select w-full"
            defaultValue={mode}
            onChange={(event) =>
              update({ mode: event.currentTarget.value as ObsidianWriteMode })
            }
          >
            <option value="create">Create new note</option>
            <option value="append">Append to existing note</option>
            <option value="overwrite">Overwrite existing note</option>
          </select>
        </FormField>
      </div>

      <div className="divide-y divide-base-300/70 border-y border-base-300/70 py-1">
        <SettingRow
          label="Use Clipboard"
          description="Copy note content to the clipboard instead of passing it in the URI (recommended for long notes)."
          htmlFor="obsidian-use-clipboard"
        >
          <input
            id="obsidian-use-clipboard"
            type="checkbox"
            className="toggle toggle-primary"
            defaultChecked={useClipboard}
            onChange={(event) =>
              update({ useClipboard: event.currentTarget.checked })
            }
          />
        </SettingRow>

        <SettingRow
          label="Silent"
          description="Save the note without opening or focusing it in Obsidian."
          htmlFor="obsidian-silent"
        >
          <input
            id="obsidian-silent"
            type="checkbox"
            className="toggle toggle-primary"
            defaultChecked={Boolean(obsidian.silent)}
            onChange={(event) => update({ silent: event.currentTarget.checked })}
          />
        </SettingRow>
      </div>

      <FormField
        label="Note Template"
        htmlFor="obsidian-template"
        hint={
          <span className="flex flex-wrap items-center gap-1.5 mt-1">
            <span>Supported variables:</span>
            {OBSIDIAN_TEMPLATE_VARIABLES.map((token) => (
              <code
                key={token}
                className="font-mono text-xs px-1.5 py-0.5 rounded bg-base-200 border border-base-300 text-base-content"
              >
                {token}
              </code>
            ))}
          </span>
        }
      >
        <textarea
          id="obsidian-template"
          rows={6}
          className="textarea w-full font-mono text-xs leading-relaxed"
          placeholder={DEFAULT_NOTE_TEMPLATE}
          defaultValue={obsidian.template ?? ""}
          onChange={(event) => update({ template: event.currentTarget.value })}
        />
      </FormField>
    </div>
  );
};

export default ObsidianSettings;

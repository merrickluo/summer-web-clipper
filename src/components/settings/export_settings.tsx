import { SettingsFormProps } from "@components/types";
import {
  FormField,
  SettingRow,
  SettingsCard,
} from "@components/settings/settings_layout";
import { availableExporters, findExporter } from "@lib/exporters";
import { isExporterEnabled } from "@lib/settings";
import { SyntheticEvent, useCallback, useState } from "react";

const ExportSettings = ({ settings, dispatch }: SettingsFormProps) => {
  const [selected, setSelected] = useState(availableExporters[0]);
  const [enabledOverrides, setEnabledOverrides] = useState<
    Record<string, boolean>
  >({});

  const handleSelectExporter = useCallback(
    (event: SyntheticEvent<HTMLSelectElement>) => {
      setSelected(findExporter(event.currentTarget.value));
    },
    [],
  );

  const enabled =
    selected.id in enabledOverrides
      ? enabledOverrides[selected.id]
      : isExporterEnabled(selected.id, settings);

  const handleToggleEnabled = useCallback(
    (event: SyntheticEvent<HTMLInputElement>) => {
      const next = event.currentTarget.checked;
      setEnabledOverrides((current) => ({ ...current, [selected.id]: next }));
      dispatch({
        type: "exporters/setEnabled",
        payload: { id: selected.id, enabled: next },
      });
    },
    [dispatch, selected],
  );

  return (
    <SettingsCard
      title="Exporter"
      description="Format and destination used when exporting a summary."
    >
      <div className="flex flex-col gap-5">
        <FormField label="Target" htmlFor="exporters">
          <select
            id="exporters"
            className="select w-full"
            onChange={handleSelectExporter}
            defaultValue={selected.id}
          >
            {availableExporters.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </FormField>

        <div className="pt-5 border-t border-base-300/70">
          <SettingRow
            label={`Enable ${selected.name}`}
            description={`Show ${selected.name} in the clipper overlay export bar.`}
            htmlFor="exporter-enabled"
          >
            <input
              id="exporter-enabled"
              type="checkbox"
              className="toggle toggle-primary"
              checked={enabled}
              onChange={handleToggleEnabled}
            />
          </SettingRow>
        </div>

        <div className="pt-5 border-t border-base-300/70">
          <selected.SettingsComp
            key={selected.id}
            settings={settings}
            dispatch={dispatch}
          />
        </div>
      </div>
    </SettingsCard>
  );
};

export default ExportSettings;

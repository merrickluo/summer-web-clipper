import { SettingsFormProps } from "@components/types";
import { FormField, SettingsCard } from "@components/settings/settings_layout";
import { availableExporters, findExporter } from "@lib/exporters";
import { SyntheticEvent, useCallback, useState } from "react";

const ExportSettings = ({ settings, dispatch }: SettingsFormProps) => {
  const [selected, setSelected] = useState(availableExporters[0]);

  const handleSelectExporter = useCallback(
    (event: SyntheticEvent<HTMLSelectElement>) => {
      const exporter =
        findExporter(event.currentTarget.value) || availableExporters[0];
      setSelected(exporter);
    },
    [],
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
            defaultValue={selected?.id}
          >
            {availableExporters.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </FormField>

        {selected && (
          <div className="pt-5 border-t border-base-300/70">
            <selected.SettingsComp settings={settings} dispatch={dispatch} />
          </div>
        )}
      </div>
    </SettingsCard>
  );
};

export default ExportSettings;

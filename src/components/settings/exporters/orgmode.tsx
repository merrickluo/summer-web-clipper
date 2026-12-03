import { SettingsFormProps } from "@src/components/types";
import { FormField } from "@components/settings/settings_layout";
import { ReactEventHandler } from "react";

const TEMPLATE_VARIABLES = ["{{url}}", "{{title}}", "{{text}}", "{{summary}}"];

const OrgModeSettings = ({ settings, dispatch }: SettingsFormProps) => {
  const { exporters: { orgmode = {} } = {} } = settings;

  const handleSetTemplate: ReactEventHandler<HTMLTextAreaElement> = (event) => {
    dispatch({
      type: "exporters/orgmode/setTemplate",
      payload: event.currentTarget.value,
    });
  };

  return (
    <FormField
      label="Org Protocol Template"
      htmlFor="template"
      hint={
        <span className="flex flex-wrap items-center gap-1.5 mt-1">
          <span>Supported variables:</span>
          {TEMPLATE_VARIABLES.map((token) => (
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
        id="template"
        rows={3}
        onChange={handleSetTemplate}
        className="textarea w-full font-mono text-xs leading-relaxed"
        placeholder="org-protocol://roam-ref?template=s&ref={{url}}&title={{title}}&body={{summary}}"
        defaultValue={orgmode.template || ""}
      />
    </FormField>
  );
};

export default OrgModeSettings;

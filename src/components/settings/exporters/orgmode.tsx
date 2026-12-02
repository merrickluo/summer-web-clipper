import { SettingsFormProps } from "@src/components/types";
import { ReactEventHandler } from "react";

const OrgModeSettings = ({ settings, dispatch }: SettingsFormProps) => {
  const { exporters: { orgmode = {} } = {} } = settings;

  const handleSetTemplate: ReactEventHandler<HTMLTextAreaElement> = (event) => {
    dispatch({
      type: "exporters/orgmode/setTemplate",
      payload: event.currentTarget.value,
    });
  };

  return (
    <fieldset className="fieldset mt-2">
      <legend className="fieldset-legend text-muted">
        Org Mode
      </legend>

      <label className="floating-label mt-4">
        <span>Template</span>
        <textarea
          id="template"
          rows={3}
          onChange={handleSetTemplate}
          className="textarea w-full"
          placeholder="org-protocol://roam-ref?template=s&ref={url}&title={title}&body={summary}"
          defaultValue={orgmode.template || ""}
        ></textarea>
      </label>
      <p className="text-sm text-muted mt-2">
        <span>Supported variables: </span>
        <code className="font-mono">
          {"{{url}} {{title}} {{text}} {{summary}}"}
        </code>
      </p>
    </fieldset>
  );
};

export default OrgModeSettings;

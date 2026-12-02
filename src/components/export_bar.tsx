import type { ComponentType } from "react";

import IconButton from "./icon_button";

export interface ExporterButton {
  id: string;
  name: string;
  Icon: ComponentType<{ className?: string }>;
}

export interface ExportStatus {
  type: "success" | "error";
  message: string;
}

interface ExportBarProps {
  exporters: ExporterButton[];
  onExport: (exporterId: string) => void;
  pendingExporterId?: string;
  status?: ExportStatus;
}

const ExportBar = ({
  exporters,
  onExport,
  pendingExporterId,
  status,
}: ExportBarProps) => {
  const pending = exporters.find(({ id }) => id === pendingExporterId);
  const message = pending ? `Saving to ${pending.name}` : status?.message;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-end">
        <p className="text-sm text-gray-500 mr-1">Save clip to...</p>
        {exporters.map(({ id, name, Icon }) => (
          <IconButton
            key={id}
            label={`Save to ${name}`}
            disabled={pending != null}
            onClick={() => onExport(id)}
            className="ml-2"
          >
            <Icon
              className={`w-6 h-6 ${
                id === pendingExporterId ? "animate-spin" : ""
              }`}
            />
          </IconButton>
        ))}
      </div>
      <p
        role="status"
        aria-live="polite"
        className={`text-xs text-right min-h-4 ${
          status?.type === "error" ? "text-red-600" : "text-gray-500"
        }`}
      >
        {message}
      </p>
    </div>
  );
};

export default ExportBar;

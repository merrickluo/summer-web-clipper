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
    <div className="swc:flex swc:flex-col swc:gap-1">
      <div className="swc:flex swc:items-center swc:justify-end">
        <p className="swc:text-sm swc:text-gray-500 swc:mr-1">Save clip to...</p>
        {exporters.map(({ id, name, Icon }) => (
          <IconButton
            key={id}
            label={`Save to ${name}`}
            disabled={pending != null}
            onClick={() => onExport(id)}
            className="swc:ml-2"
          >
            <Icon
              className={`swc:w-6 swc:h-6 ${
                id === pendingExporterId ? "swc:animate-spin" : ""
              }`}
            />
          </IconButton>
        ))}
      </div>
      <p
        role="status"
        aria-live="polite"
        className={`swc:text-xs swc:text-right swc:min-h-4 ${
          status?.type === "error" ? "swc:text-red-600" : "swc:text-gray-500"
        }`}
      >
        {message}
      </p>
    </div>
  );
};

export default ExportBar;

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
  onOpenSettings?: () => void;
  loading?: boolean;
  pendingExporterId?: string;
  status?: ExportStatus;
}

const ExportBar = ({
  exporters,
  onExport,
  onOpenSettings,
  loading = false,
  pendingExporterId,
  status,
}: ExportBarProps) => {
  const pending = exporters.find(({ id }) => id === pendingExporterId);
  const message = pending ? `Saving to ${pending.name}` : status?.message;

  if (loading) {
    return <div className="min-h-10" />;
  }

  if (exporters.length === 0) {
    return (
      <div className="flex items-center justify-end gap-2">
        <p className="text-sm text-gray-500 dark:text-gray-400">No exporters enabled.</p>
        {onOpenSettings && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="text-sm font-medium text-blue-600 bg-transparent border-0 p-0 cursor-pointer hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded dark:text-blue-400 dark:focus-visible:ring-blue-400"
          >
            Configure
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-end">
        <p className="text-sm text-gray-500 mr-1 dark:text-gray-400">Save clip to...</p>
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
          status?.type === "error"
            ? "text-red-600 dark:text-red-400"
            : "text-gray-500 dark:text-gray-400"
        }`}
      >
        {message}
      </p>
    </div>
  );
};

export default ExportBar;

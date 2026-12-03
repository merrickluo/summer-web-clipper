import { ReactNode } from "react";

interface SettingsCardProps {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}

export const SettingsCard = ({
  title,
  description,
  action,
  children,
}: SettingsCardProps) => (
  <section className="bg-base-100 border border-base-300 rounded-xl shadow-xs">
    {(title || description || action) && (
      <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-base-300/70">
        <div className="min-w-0">
          {title && <h2 className="text-sm font-semibold">{title}</h2>}
          {description && (
            <p className="text-xs text-muted mt-0.5">{description}</p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    )}
    <div className="p-5">{children}</div>
  </section>
);

interface SettingRowProps {
  label: string;
  description?: string;
  htmlFor?: string;
  children: ReactNode;
}

export const SettingRow = ({
  label,
  description,
  htmlFor,
  children,
}: SettingRowProps) => (
  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
    <div className="min-w-0">
      {htmlFor ? (
        <label htmlFor={htmlFor} className="text-sm font-medium block">
          {label}
        </label>
      ) : (
        <span className="text-sm font-medium block">{label}</span>
      )}
      {description && (
        <p className="text-xs text-muted mt-0.5">{description}</p>
      )}
    </div>
    <div className="shrink-0">{children}</div>
  </div>
);

interface FormFieldProps {
  label: string;
  htmlFor?: string;
  hint?: ReactNode;
  children: ReactNode;
}

export const FormField = ({
  label,
  htmlFor,
  hint,
  children,
}: FormFieldProps) => (
  <div className="flex flex-col gap-1.5">
    <label htmlFor={htmlFor} className="text-sm font-medium">
      {label}
    </label>
    {children}
    {hint && <p className="text-xs text-muted">{hint}</p>}
  </div>
);

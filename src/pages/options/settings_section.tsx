import { ReactNode } from "react";

interface SettingsSectionProps {
  id: string;
  title: string;
  description?: string;
  children: ReactNode;
}

export const SettingsSection = ({
  id,
  title,
  description,
  children,
}: SettingsSectionProps) => (
  <section
    id={id}
    aria-labelledby={`${id}-heading`}
    className="scroll-mt-8 flex flex-col gap-4"
  >
    <div>
      <h2
        id={`${id}-heading`}
        className="text-lg font-semibold tracking-tight"
      >
        {title}
      </h2>
      {description && <p className="text-sm text-muted mt-1">{description}</p>}
    </div>
    {children}
  </section>
);

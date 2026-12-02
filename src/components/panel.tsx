import type { ReactNode } from "react";

interface PanelProps {
  children: ReactNode;
  className?: string;
}

const Panel = ({ children, className = "" }: PanelProps) => {
  return (
    <div
      className={`flex flex-col h-full min-h-0 overflow-hidden ${className}`}
    >
      {children}
    </div>
  );
};

export const PanelBody = ({ children, className = "" }: PanelProps) => {
  return (
    <div
      className={`flex-1 min-h-0 overflow-y-auto ${className}`}
    >
      {children}
    </div>
  );
};

export const PanelFooter = ({ children, className = "" }: PanelProps) => {
  return <div className={`shrink-0 ${className}`}>{children}</div>;
};

export default Panel;

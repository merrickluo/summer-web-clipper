import type { ReactNode } from "react";

interface PanelProps {
  children: ReactNode;
  className?: string;
}

const Panel = ({ children, className = "" }: PanelProps) => {
  return (
    <div
      className={`swc:flex swc:flex-col swc:h-full swc:min-h-0 swc:overflow-hidden ${className}`}
    >
      {children}
    </div>
  );
};

export const PanelBody = ({ children, className = "" }: PanelProps) => {
  return (
    <div
      className={`swc:flex-1 swc:min-h-0 swc:overflow-y-auto ${className}`}
    >
      {children}
    </div>
  );
};

export const PanelFooter = ({ children, className = "" }: PanelProps) => {
  return <div className={`swc:shrink-0 ${className}`}>{children}</div>;
};

export default Panel;

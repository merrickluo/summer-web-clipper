import type { ReactElement } from "react";

interface IconButtonProps {
  label: string;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  children: ReactElement;
}

const IconButton = ({
  label,
  onClick,
  disabled,
  className = "",
  children,
}: IconButtonProps) => {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={`swc:inline-flex swc:items-center swc:justify-center swc:p-1 swc:rounded-md swc:bg-transparent swc:border-0 swc:cursor-pointer swc:disabled:cursor-not-allowed swc:disabled:opacity-50 swc:hover:text-blue-600 swc:focus-visible:outline-none swc:focus-visible:ring-2 swc:focus-visible:ring-blue-500 ${className}`}
    >
      {children}
    </button>
  );
};

export default IconButton;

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
      className={`inline-flex items-center justify-center p-1 rounded-md bg-transparent border-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:text-blue-400 dark:focus-visible:ring-blue-400 ${className}`}
    >
      {children}
    </button>
  );
};

export default IconButton;

import { ReactElement, useCallback } from "react";

interface MenuItemProps {
  title: string;
  icon: ReactElement;
  selected?: boolean;
  onClick?: (title: string) => void;
}

const MenuItem = ({ icon, title, selected, onClick }: MenuItemProps) => {
  const handleClick = useCallback(() => {
    if (onClick) {
      onClick(title);
    }
  }, [title, onClick]);

  const tone = selected
    ? "bg-base-100 text-base-content font-semibold shadow-xs ring-1 ring-base-300"
    : "text-base-content/70 font-medium hover:bg-base-200/80 hover:text-base-content";

  return (
    <button
      type="button"
      role="tab"
      aria-selected={!!selected}
      onClick={handleClick}
      className={`flex items-center gap-2.5 md:w-full text-left px-3 py-2 rounded-lg text-sm cursor-pointer select-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${tone}`}
    >
      <span className="text-lg shrink-0" aria-hidden="true">
        {icon}
      </span>
      <span className="truncate">{title}</span>
    </button>
  );
};

export default MenuItem;

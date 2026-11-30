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
    ? "swc:bg-blue-200"
    : "swc:bg-transparent swc:hover:bg-gray-100";

  return (
    <button
      type="button"
      role="tab"
      aria-selected={!!selected}
      onClick={handleClick}
      className={`swc:w-full swc:text-left swc:p-2 swc:my-2 swc:rounded-lg swc:border-0 swc:cursor-pointer swc:select-none swc:focus-visible:outline-none swc:focus-visible:ring-2 swc:focus-visible:ring-blue-500 ${tone}`}
    >
      <span className="swc:flex swc:flex-row swc:justify-start swc:items-center">
        <span className="swc:p-1 swc:mr-4 swc:text-2xl">{icon}</span>
        <span className="swc:font-bold">{title}</span>
      </span>
    </button>
  );
};

export default MenuItem;

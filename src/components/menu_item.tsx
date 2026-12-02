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
    ? "bg-blue-200"
    : "bg-transparent hover:bg-gray-100";

  return (
    <button
      type="button"
      role="tab"
      aria-selected={!!selected}
      onClick={handleClick}
      className={`w-full text-left p-2 my-2 rounded-lg border-0 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${tone}`}
    >
      <span className="flex flex-row justify-start items-center">
        <span className="p-1 mr-4 text-2xl">{icon}</span>
        <span className="font-bold">{title}</span>
      </span>
    </button>
  );
};

export default MenuItem;

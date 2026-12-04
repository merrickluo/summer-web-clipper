import Icon from "@assets/icon";

interface CollapsedBadgeProps {
  onClick: () => void;
}

const CollapsedBadge = ({ onClick }: CollapsedBadgeProps) => {
  return (
    <button
      type="button"
      aria-label="Restore Summer Web Clipper panel"
      title="Restore Summer Web Clipper panel"
      onClick={onClick}
      className="fixed z-999 bottom-2 right-2 flex items-center gap-2 rounded-full border border-gray-300 bg-gray-50 text-gray-900 shadow-sm px-3 py-1.5 cursor-pointer hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:hover:bg-gray-800 dark:focus-visible:ring-blue-400"
    >
      <Icon className="w-6 h-6 shrink-0" />
      <span className="text-sm font-medium">Summer Web Clipper</span>
    </button>
  );
};

export default CollapsedBadge;

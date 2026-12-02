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
      className="swc:fixed swc:z-999 swc:bottom-2 swc:right-2 swc:flex swc:items-center swc:gap-2 swc:rounded-full swc:border swc:border-gray-300 swc:bg-gray-50 swc:text-gray-900 swc:shadow-sm swc:px-3 swc:py-1.5 swc:cursor-pointer swc:hover:bg-gray-100 swc:focus-visible:outline-none swc:focus-visible:ring-2 swc:focus-visible:ring-blue-500"
    >
      <Icon className="swc:w-6 swc:h-6 swc:shrink-0" />
      <span className="swc:text-sm swc:font-medium">Summer Web Clipper</span>
    </button>
  );
};

export default CollapsedBadge;

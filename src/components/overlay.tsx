import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type Ref,
  type RefObject,
  useRef,
} from "react";

import {
  OVERLAY_MIN_HEIGHT,
  OVERLAY_MIN_WIDTH,
  isOverlayArrowKey,
  resizeFromDrag,
  resizeFromKeys,
  type OverlaySize,
  type ViewportSize,
} from "@lib/overlay-size";

import Panel from "./panel";

interface OverlayProps {
  children: ReactElement | ReactElement[];
  size?: OverlaySize | null;
  getViewport?: () => ViewportSize;
  onSizeChange?: (size: OverlaySize) => void;
  onSizeCommit?: (size: OverlaySize) => void;
  ref?: Ref<HTMLDivElement>;
}

const Overlay = ({
  children,
  size,
  getViewport,
  onSizeChange,
  onSizeCommit,
  ref,
}: OverlayProps) => {
  const style = size ? { width: size.width, height: size.height } : undefined;
  const dragStart = useRef<{ size: OverlaySize; x: number; y: number } | null>(
    null,
  );

  const currentSize = (): OverlaySize => {
    if (size) {
      return size;
    }

    const element = (ref as RefObject<HTMLDivElement> | null)?.current;
    if (element) {
      const rect = element.getBoundingClientRect();
      return { width: rect.width, height: rect.height };
    }

    return { width: OVERLAY_MIN_WIDTH, height: OVERLAY_MIN_HEIGHT };
  };

  const resizeAt = (x: number, y: number): OverlaySize | null => {
    const start = dragStart.current;
    if (!start || !getViewport) {
      return null;
    }

    return resizeFromDrag(
      start.size,
      { dx: x - start.x, dy: y - start.y },
      getViewport(),
    );
  };

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = {
      size: currentSize(),
      x: event.clientX,
      y: event.clientY,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const next = resizeAt(event.clientX, event.clientY);
    if (next) {
      onSizeChange?.(next);
    }
  };

  const handlePointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    const next = resizeAt(event.clientX, event.clientY);
    dragStart.current = null;
    if (next) {
      onSizeChange?.(next);
      onSizeCommit?.(next);
    }
  };

  const handlePointerCancel = () => {
    dragStart.current = null;
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!isOverlayArrowKey(event.key) || !getViewport) {
      return;
    }

    event.preventDefault();
    const next = resizeFromKeys(
      currentSize(),
      event.key,
      getViewport(),
      event.shiftKey,
    );
    onSizeChange?.(next);
    onSizeCommit?.(next);
  };

  const sizeClasses = size
    ? ""
    : "w-[clamp(20rem,33vw,30rem)] h-[clamp(24rem,60vh,44rem)]";

  return (
    <div
      ref={ref}
      style={style}
      className={`fixed z-999 bottom-2 right-2 ${sizeClasses} max-w-[calc(100vw-1rem)] max-h-[calc(100vh-1rem)] rounded-lg border border-gray-300 bg-gray-50 text-gray-900 shadow-sm overflow-hidden dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100`}
    >
      <Panel>{children}</Panel>
      <button
        type="button"
        aria-label="Resize panel"
        title="Resize panel"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onKeyDown={handleKeyDown}
        className="absolute top-0 left-0 z-10 flex items-center justify-center w-4 h-4 p-0 bg-transparent border-0 rounded-br-md cursor-nwse-resize touch-none hover:bg-blue-600/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:bg-blue-400/20 dark:focus-visible:ring-blue-400"
      >
        <span
          aria-hidden
          className="block w-2 h-2 border-t-2 border-l-2 border-gray-400 rounded-tl dark:border-gray-500"
        />
      </button>
    </div>
  );
};

export default Overlay;

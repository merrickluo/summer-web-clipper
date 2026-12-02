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
  onSizeChange?: (size: OverlaySize) => void;
  onSizeCommit?: (size: OverlaySize) => void;
  ref?: Ref<HTMLDivElement>;
}

const currentViewport = (): ViewportSize => ({
  width: window.innerWidth,
  height: window.innerHeight,
});

const Overlay = ({
  children,
  size,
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
    if (!start) {
      return null;
    }

    return resizeFromDrag(
      start.size,
      { dx: x - start.x, dy: y - start.y },
      currentViewport(),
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
    if (!isOverlayArrowKey(event.key)) {
      return;
    }

    event.preventDefault();
    const next = resizeFromKeys(
      currentSize(),
      event.key,
      currentViewport(),
      event.shiftKey,
    );
    onSizeChange?.(next);
    onSizeCommit?.(next);
  };

  const sizeClasses = size
    ? ""
    : "swc:w-[clamp(20rem,33vw,30rem)] swc:h-[clamp(24rem,60vh,44rem)]";

  return (
    <div
      ref={ref}
      style={style}
      className={`swc:fixed swc:z-999 swc:bottom-2 swc:right-2 ${sizeClasses} swc:max-w-[calc(100vw-1rem)] swc:max-h-[calc(100vh-1rem)] swc:rounded-lg swc:border swc:border-gray-300 swc:bg-gray-50 swc:text-gray-900 swc:shadow-sm swc:overflow-hidden`}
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
        className="swc:absolute swc:top-0 swc:left-0 swc:z-10 swc:flex swc:items-center swc:justify-center swc:w-4 swc:h-4 swc:p-0 swc:bg-transparent swc:border-0 swc:rounded-br-md swc:cursor-nwse-resize swc:touch-none swc:hover:bg-blue-600/20 swc:focus-visible:outline-none swc:focus-visible:ring-2 swc:focus-visible:ring-blue-500"
      >
        <span
          aria-hidden
          className="swc:block swc:w-2 swc:h-2 swc:border-t-2 swc:border-l-2 swc:border-gray-400 swc:rounded-tl"
        />
      </button>
    </div>
  );
};

export default Overlay;

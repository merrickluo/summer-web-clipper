import { localStorageGet, localStorageSet } from "./browser";

export interface OverlaySize {
  width: number;
  height: number;
}

export interface ViewportSize {
  width: number;
  height: number;
}

export interface OverlayDelta {
  dx: number;
  dy: number;
}

export const OVERLAY_MIN_WIDTH = 320;
export const OVERLAY_MAX_WIDTH = 480;
export const OVERLAY_MIN_HEIGHT = 384;
export const OVERLAY_MAX_HEIGHT = 704;
export const OVERLAY_COLLAPSE_WIDTH = 220;
export const OVERLAY_COLLAPSE_HEIGHT = 180;
export const OVERLAY_EDGE_MARGIN = 16;

export const OVERLAY_KEYBOARD_STEP = 16;
export const OVERLAY_KEYBOARD_STEP_LARGE = 64;

export const OVERLAY_ARROW_KEYS = [
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
] as const;

export type OverlayArrowKey = (typeof OVERLAY_ARROW_KEYS)[number];

export const isOverlayArrowKey = (key: string): key is OverlayArrowKey =>
  OVERLAY_ARROW_KEYS.includes(key as OverlayArrowKey);

export const parseOverlaySize = (value: unknown): OverlaySize | null => {
  if (typeof value !== "object" || value === null) {
    return null;
  }

  const { width, height } = value as Partial<OverlaySize>;
  if (typeof width !== "number" || typeof height !== "number") {
    return null;
  }

  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return null;
  }

  return { width, height };
};

export const clampOverlaySize = (
  size: OverlaySize,
  viewport: ViewportSize,
): OverlaySize => ({
  width: Math.min(
    Math.max(size.width, 1),
    Math.max(1, viewport.width - OVERLAY_EDGE_MARGIN),
  ),
  height: Math.min(
    Math.max(size.height, 1),
    Math.max(1, viewport.height - OVERLAY_EDGE_MARGIN),
  ),
});

export const restoreOverlaySize = (
  value: unknown,
  viewport: ViewportSize,
): OverlaySize | null => {
  const parsed = parseOverlaySize(value);
  return parsed === null ? null : clampOverlaySize(parsed, viewport);
};

// The panel is anchored bottom-right, so a negative delta grows it toward
// the top-left while the resize grip follows the pointer.
export const resizeFromDrag = (
  start: OverlaySize,
  delta: OverlayDelta,
  viewport: ViewportSize,
): OverlaySize =>
  clampOverlaySize(
    {
      width: start.width - delta.dx,
      height: start.height - delta.dy,
    },
    viewport,
  );

export const resizeFromKeys = (
  start: OverlaySize,
  key: OverlayArrowKey,
  viewport: ViewportSize,
  shift = false,
): OverlaySize => {
  const step = shift ? OVERLAY_KEYBOARD_STEP_LARGE : OVERLAY_KEYBOARD_STEP;
  const dx = key === "ArrowLeft" ? -step : key === "ArrowRight" ? step : 0;
  const dy = key === "ArrowUp" ? -step : key === "ArrowDown" ? step : 0;
  return resizeFromDrag(start, { dx, dy }, viewport);
};

export const shouldAutoCollapse = (size: OverlaySize): boolean =>
  size.width < OVERLAY_COLLAPSE_WIDTH || size.height < OVERLAY_COLLAPSE_HEIGHT;

const OVERLAY_SIZE_STORAGE_KEY = "overlaySize";

export const loadStoredOverlaySize = async (
  viewport: ViewportSize,
): Promise<OverlaySize | null> => {
  const stored = await localStorageGet();
  return restoreOverlaySize(stored?.[OVERLAY_SIZE_STORAGE_KEY], viewport);
};

export const storeOverlaySize = async (size: OverlaySize): Promise<void> => {
  await localStorageSet({ [OVERLAY_SIZE_STORAGE_KEY]: size });
};

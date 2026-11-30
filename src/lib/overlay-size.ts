import { localStorageGet, localStorageSet } from "./browser";

export interface OverlaySize {
  width: number;
  height: number;
}

export interface ViewportSize {
  width: number;
  height: number;
}

export const OVERLAY_MIN_WIDTH = 320;
export const OVERLAY_MAX_WIDTH = 480;
export const OVERLAY_MIN_HEIGHT = 384;
export const OVERLAY_MAX_HEIGHT = 704;
export const OVERLAY_EDGE_MARGIN = 16;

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
    Math.max(size.width, OVERLAY_MIN_WIDTH),
    OVERLAY_MAX_WIDTH,
    Math.max(0, viewport.width - OVERLAY_EDGE_MARGIN),
  ),
  height: Math.min(
    Math.max(size.height, OVERLAY_MIN_HEIGHT),
    OVERLAY_MAX_HEIGHT,
    Math.max(0, viewport.height - OVERLAY_EDGE_MARGIN),
  ),
});

export const restoreOverlaySize = (
  value: unknown,
  viewport: ViewportSize,
): OverlaySize | null => {
  const parsed = parseOverlaySize(value);
  return parsed === null ? null : clampOverlaySize(parsed, viewport);
};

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

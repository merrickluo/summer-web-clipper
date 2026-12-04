import type { ViewportSize } from "@lib/overlay-size";

const CONTENT_INJECTED = Symbol.for("swc.contentInjected");
const TOGGLE_OVERLAY_EVENT = "swc:toggle-overlay";

type ContentWindow = Window & { [CONTENT_INJECTED]?: boolean };

export const claimContentInjection = (): boolean => {
  const win = window as ContentWindow;
  if (win[CONTENT_INJECTED]) {
    return false;
  }
  win[CONTENT_INJECTED] = true;
  return true;
};

export const currentUrl = (): string => window.location.href;

export const currentViewport = (): ViewportSize => ({
  width: window.innerWidth,
  height: window.innerHeight,
});

export const dispatchToggleOverlay = (): void => {
  window.dispatchEvent(new CustomEvent(TOGGLE_OVERLAY_EVENT));
};

export const onToggleOverlay = (handler: () => void): (() => void) => {
  window.addEventListener(TOGGLE_OVERLAY_EVENT, handler);
  return () => window.removeEventListener(TOGGLE_OVERLAY_EVENT, handler);
};

export const onEscapeKey = (handler: () => void): (() => void) => {
  const listener = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      handler();
    }
  };
  window.addEventListener("keydown", listener);
  return () => window.removeEventListener("keydown", listener);
};

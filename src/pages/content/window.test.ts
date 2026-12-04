import { jest } from "@jest/globals";
import {
  claimContentInjection,
  currentUrl,
  currentViewport,
  dispatchToggleOverlay,
  onEscapeKey,
  onToggleOverlay,
} from "./window";

const makeFakeWindow = (overrides: Record<string, unknown> = {}) => {
  const listeners = new Map<string, Set<EventListener>>();

  const addEventListener = (type: string, listener: EventListener) => {
    let set = listeners.get(type);
    if (!set) {
      set = new Set();
      listeners.set(type, set);
    }
    set.add(listener);
  };

  const removeEventListener = (type: string, listener: EventListener) => {
    listeners.get(type)?.delete(listener);
  };

  const dispatchEvent = (event: Event) => {
    for (const listener of listeners.get(event.type) ?? []) {
      listener(event);
    }
    return true;
  };

  return {
    innerWidth: 1280,
    innerHeight: 720,
    location: { href: "https://example.com/post" },
    addEventListener,
    removeEventListener,
    dispatchEvent,
    ...overrides,
  } as unknown as Window;
};

describe("content window adapter", () => {
  const originalWindow = (globalThis as { window?: Window }).window;

  afterEach(() => {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: Window }).window;
    } else {
      (globalThis as { window?: Window }).window = originalWindow;
    }
  });

  test("claimContentInjection returns true once per window", () => {
    const win = makeFakeWindow();
    (globalThis as { window?: Window }).window = win;

    expect(claimContentInjection()).toBe(true);
    expect(claimContentInjection()).toBe(false);
  });

  test("reads currentUrl and currentViewport from window", () => {
    (globalThis as { window?: Window }).window = makeFakeWindow({
      innerWidth: 1440,
      innerHeight: 900,
      location: { href: "https://example.com/article" },
    });

    expect(currentUrl()).toBe("https://example.com/article");
    expect(currentViewport()).toEqual({ width: 1440, height: 900 });
  });

  test("dispatches and listens to toggle overlay events and unsubscribes cleanly", () => {
    (globalThis as { window?: Window }).window = makeFakeWindow();
    const handler = jest.fn();

    const unsubscribe = onToggleOverlay(handler);
    dispatchToggleOverlay();
    expect(handler).toHaveBeenCalledTimes(1);

    unsubscribe();
    dispatchToggleOverlay();
    expect(handler).toHaveBeenCalledTimes(1);
  });

  test("invokes escape handler only on Escape key and unsubscribes cleanly", () => {
    const win = makeFakeWindow();
    (globalThis as { window?: Window }).window = win;
    const handler = jest.fn();

    const unsubscribe = onEscapeKey(handler);
    win.dispatchEvent({ type: "keydown", key: "Enter" } as unknown as Event);
    expect(handler).not.toHaveBeenCalled();

    win.dispatchEvent({ type: "keydown", key: "Escape" } as unknown as Event);
    expect(handler).toHaveBeenCalledTimes(1);

    unsubscribe();
    win.dispatchEvent({ type: "keydown", key: "Escape" } as unknown as Event);
    expect(handler).toHaveBeenCalledTimes(1);
  });
});

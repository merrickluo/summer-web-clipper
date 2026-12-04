import { jest } from "@jest/globals";
import { onScrollOrResize, viewportMetrics } from "./window";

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
    innerHeight: 800,
    scrollY: 120,
    addEventListener,
    removeEventListener,
    dispatchEvent,
    ...overrides,
  } as unknown as Window;
};

describe("options window adapter", () => {
  const originalWindow = (globalThis as { window?: Window }).window;

  afterEach(() => {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: Window }).window;
    } else {
      (globalThis as { window?: Window }).window = originalWindow;
    }
  });

  test("reads viewportMetrics from window", () => {
    (globalThis as { window?: Window }).window = makeFakeWindow({
      innerHeight: 900,
      scrollY: 250,
    });

    expect(viewportMetrics()).toEqual({ height: 900, scrollY: 250 });
  });

  test("subscribes to scroll and resize and unsubscribes cleanly", () => {
    const win = makeFakeWindow();
    (globalThis as { window?: Window }).window = win;
    const handler = jest.fn();

    const unsubscribe = onScrollOrResize(handler);
    win.dispatchEvent({ type: "scroll" } as Event);
    win.dispatchEvent({ type: "resize" } as Event);
    expect(handler).toHaveBeenCalledTimes(2);

    unsubscribe();
    win.dispatchEvent({ type: "scroll" } as Event);
    win.dispatchEvent({ type: "resize" } as Event);
    expect(handler).toHaveBeenCalledTimes(2);
  });
});

import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { watchUrlChanges } from "./url-watcher";

const INTERVAL = 500;
const SETTLE = 500;

const startWatcher = (url: { current: string }) => {
  const onUrlChange = jest.fn();
  const stop = watchUrlChanges({
    readUrl: () => url.current,
    onUrlChange,
    intervalMs: INTERVAL,
    settleMs: SETTLE,
  });
  return { onUrlChange, stop };
};

describe("watchUrlChanges", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("does not notify while the url is unchanged", () => {
    const url = { current: "https://a.example/x" };
    const { onUrlChange } = startWatcher(url);

    jest.advanceTimersByTime(INTERVAL * 10);

    expect(onUrlChange).not.toHaveBeenCalled();
  });

  it("notifies once after the url changes and settles", () => {
    const url = { current: "https://a.example/x" };
    const { onUrlChange } = startWatcher(url);

    url.current = "https://a.example/y";
    jest.advanceTimersByTime(INTERVAL);

    expect(onUrlChange).not.toHaveBeenCalled();

    jest.advanceTimersByTime(SETTLE);

    expect(onUrlChange).toHaveBeenCalledTimes(1);
  });

  it("does not notify again for an already reported url", () => {
    const url = { current: "https://a.example/x" };
    const { onUrlChange } = startWatcher(url);

    url.current = "https://a.example/y";
    jest.advanceTimersByTime(INTERVAL + SETTLE);
    jest.advanceTimersByTime(INTERVAL * 10);

    expect(onUrlChange).toHaveBeenCalledTimes(1);
  });

  it("notifies again when the url moves on before settling", () => {
    const url = { current: "https://a.example/x" };
    const { onUrlChange } = startWatcher(url);

    url.current = "https://a.example/y";
    jest.advanceTimersByTime(INTERVAL);
    url.current = "https://a.example/z";
    jest.advanceTimersByTime(INTERVAL + SETTLE);

    expect(onUrlChange).toHaveBeenCalledTimes(1);
  });

  it("stops notifying after cleanup", () => {
    const url = { current: "https://a.example/x" };
    const { onUrlChange, stop } = startWatcher(url);

    stop();
    url.current = "https://a.example/y";
    jest.advanceTimersByTime(INTERVAL * 4 + SETTLE);

    expect(onUrlChange).not.toHaveBeenCalled();
    expect(jest.getTimerCount()).toBe(0);
  });

  it("drops a pending notification when stopped", () => {
    const url = { current: "https://a.example/x" };
    const { onUrlChange, stop } = startWatcher(url);

    url.current = "https://a.example/y";
    jest.advanceTimersByTime(INTERVAL);
    stop();
    jest.advanceTimersByTime(SETTLE);

    expect(onUrlChange).not.toHaveBeenCalled();
    expect(jest.getTimerCount()).toBe(0);
  });
});

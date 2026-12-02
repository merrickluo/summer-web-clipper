import { createDebouncedQueue } from "./debounce";

describe("createDebouncedQueue", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test("does not call the handler before the wait elapses", () => {
    const handler = jest.fn();
    const queue = createDebouncedQueue(handler, 500);

    queue.enqueue("a");
    expect(handler).not.toHaveBeenCalled();

    jest.advanceTimersByTime(499);
    expect(handler).not.toHaveBeenCalled();

    jest.advanceTimersByTime(1);
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith(["a"]);
  });

  test("delivers all items enqueued within the wait, in order", () => {
    const handler = jest.fn();
    const queue = createDebouncedQueue(handler, 500);

    queue.enqueue("a");
    jest.advanceTimersByTime(200);
    queue.enqueue("b");
    jest.advanceTimersByTime(200);
    queue.enqueue("c");

    expect(handler).not.toHaveBeenCalled();

    jest.advanceTimersByTime(500);
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith(["a", "b", "c"]);
  });

  test("flush delivers pending items immediately and only once", () => {
    const handler = jest.fn();
    const queue = createDebouncedQueue(handler, 500);

    queue.enqueue("a");
    queue.enqueue("b");
    queue.flush();

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith(["a", "b"]);

    queue.flush();
    expect(handler).toHaveBeenCalledTimes(1);
  });

  test("flush with nothing pending does not call the handler", () => {
    const handler = jest.fn();
    const queue = createDebouncedQueue(handler, 500);

    queue.flush();
    expect(handler).not.toHaveBeenCalled();
  });

  test("cancel drops pending items and stops the timer", () => {
    const handler = jest.fn();
    const queue = createDebouncedQueue(handler, 500);

    queue.enqueue("a");
    queue.cancel();
    jest.advanceTimersByTime(1000);

    expect(handler).not.toHaveBeenCalled();
  });
});

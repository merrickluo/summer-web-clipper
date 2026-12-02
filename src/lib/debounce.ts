export interface DebouncedQueue<T> {
  enqueue: (item: T) => void;
  flush: () => void;
  cancel: () => void;
}

export const createDebouncedQueue = <T>(
  handle: (items: T[]) => void,
  waitMs: number,
): DebouncedQueue<T> => {
  let pending: T[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;

  const flush = () => {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }

    if (pending.length === 0) {
      return;
    }

    const items = pending;
    pending = [];
    handle(items);
  };

  return {
    enqueue: (item) => {
      pending.push(item);
      if (timer !== undefined) {
        clearTimeout(timer);
      }
      timer = setTimeout(flush, waitMs);
    },
    flush,
    cancel: () => {
      if (timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
      }
      pending = [];
    },
  };
};

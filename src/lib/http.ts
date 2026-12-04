export const REQUEST_TIMEOUT_MS = 30_000;

export interface InactivityTimeout {
  signal: AbortSignal;
  touch: () => void;
  clear: () => void;
  isTimedOut: () => boolean;
  timeoutError: Error;
}

export const createInactivityTimeout = (
  label: string,
  timeoutMs = REQUEST_TIMEOUT_MS,
  externalSignal?: AbortSignal,
): InactivityTimeout => {
  const controller = new AbortController();
  const timeoutError = new Error(
    `${label} request timed out after ${timeoutMs}ms`,
  );
  let timer: ReturnType<typeof setTimeout> | undefined;
  let timedOut = false;

  const clearTimer = () => {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
  };

  const onExternalAbort = () => {
    clearTimer();
    controller.abort(externalSignal?.reason);
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  const touch = () => {
    if (controller.signal.aborted) {
      return;
    }

    clearTimer();
    timer = setTimeout(() => {
      timedOut = true;
      controller.abort(timeoutError);
    }, timeoutMs);
  };

  const clear = () => {
    clearTimer();
    externalSignal?.removeEventListener("abort", onExternalAbort);
  };

  touch();

  return {
    signal: controller.signal,
    touch,
    clear,
    isTimedOut: () => timedOut,
    timeoutError,
  };
};

export const fetchWithTimeout = async (
  input: string,
  init: RequestInit,
  label: string,
  timeoutMs = REQUEST_TIMEOUT_MS,
  externalSignal?: AbortSignal,
): Promise<Response> => {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  const signal = externalSignal
    ? AbortSignal.any([timeoutSignal, externalSignal])
    : timeoutSignal;

  try {
    return await fetch(input, { ...init, signal });
  } catch (error) {
    if (timeoutSignal.aborted) {
      throw new Error(`${label} request timed out after ${timeoutMs}ms`);
    }

    throw error;
  }
};

export const assertResponseOk = async (
  response: Response,
  label: string,
): Promise<void> => {
  if (!response.ok) {
    const body = await response.text();

    throw new Error(
      `${label} request failed (${response.status}): ${body.slice(0, 300)}`,
    );
  }
};

export const readJsonResponse = async <T>(
  response: Response,
  label: string,
): Promise<T> => {
  await assertResponseOk(response, label);
  return (await response.json()) as T;
};

const readWithAbort = async (
  reader: ReadableStreamDefaultReader<Uint8Array>,
  signal: AbortSignal,
): Promise<ReadableStreamReadResult<Uint8Array>> => {
  if (signal.aborted) {
    throw signal.reason ?? new DOMException("Aborted", "AbortError");
  }

  return await new Promise((resolve, reject) => {
    const onAbort = () => {
      void reader.cancel().catch(() => {});
      reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
    };

    signal.addEventListener("abort", onAbort, { once: true });
    reader.read().then(
      (result) => {
        signal.removeEventListener("abort", onAbort);
        resolve(result);
      },
      (error) => {
        signal.removeEventListener("abort", onAbort);
        reject(error);
      },
    );
  });
};

export const readSseData = async (
  response: Response,
  label: string,
  inactivity: InactivityTimeout,
  onData: (data: string) => boolean | void,
): Promise<void> => {
  if (!response.body) {
    throw new Error(`${label} streaming response has no body`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let done = false;

  const processLine = (rawLine: string) => {
    const line = rawLine.endsWith("\r") ? rawLine.slice(0, -1) : rawLine;
    if (!line || line.startsWith(":") || !line.startsWith("data:")) {
      return;
    }

    const data = line.slice(5).trim();
    if (!data) {
      return;
    }

    if (onData(data) === true) {
      done = true;
    }
  };

  try {
    while (!done) {
      const result = await readWithAbort(reader, inactivity.signal);
      if (result.done) {
        break;
      }

      inactivity.touch();
      buffer += decoder.decode(result.value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        processLine(line);
        if (done) {
          break;
        }
      }
    }

    if (!done) {
      buffer += decoder.decode();
      if (buffer.length > 0) {
        for (const line of buffer.split("\n")) {
          processLine(line);
          if (done) {
            break;
          }
        }
      }
    } else {
      await reader.cancel().catch(() => {});
    }
  } catch (error) {
    await reader.cancel().catch(() => {});
    if (inactivity.isTimedOut()) {
      throw inactivity.timeoutError;
    }
    throw error;
  } finally {
    reader.releaseLock();
  }
};

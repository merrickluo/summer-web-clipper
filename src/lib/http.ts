export const REQUEST_TIMEOUT_MS = 30_000;

export const fetchWithTimeout = async (
  input: string,
  init: RequestInit,
  label: string,
  timeoutMs = REQUEST_TIMEOUT_MS,
): Promise<Response> => {
  const signal = AbortSignal.timeout(timeoutMs);

  try {
    return await fetch(input, { ...init, signal });
  } catch (error) {
    if (signal.aborted) {
      throw new Error(`${label} request timed out after ${timeoutMs}ms`);
    }

    throw error;
  }
};

export const readJsonResponse = async <T>(
  response: Response,
  label: string,
): Promise<T> => {
  if (!response.ok) {
    const body = await response.text();

    throw new Error(
      `${label} request failed (${response.status}): ${body.slice(0, 300)}`,
    );
  }

  return (await response.json()) as T;
};

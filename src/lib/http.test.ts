import {
  createInactivityTimeout,
  fetchWithTimeout,
  readJsonResponse,
} from "./http";

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

const url = "https://example.test";

describe("readJsonResponse", () => {
  test("returns the parsed body for a successful response", async () => {
    const data = { transcript: [{ text: "hello" }] };

    await expect(readJsonResponse(jsonResponse(data), "Test")).resolves.toEqual(
      data,
    );
  });

  test("rejects with the label, status and body for a failed response", async () => {
    const response = new Response("invalid api key", { status: 401 });

    await expect(readJsonResponse(response, "Provider")).rejects.toThrow(
      new Error("Provider request failed (401): invalid api key"),
    );
  });

  test("truncates a long error body to 300 characters", async () => {
    const body = "x".repeat(300) + "overflow";
    const response = new Response(body, { status: 500 });

    await expect(readJsonResponse(response, "Provider")).rejects.toThrow(
      new Error(`Provider request failed (500): ${"x".repeat(300)}`),
    );
  });
});

describe("fetchWithTimeout", () => {
  const originalFetch = globalThis.fetch;
  const fetchMock = jest.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
  });

  afterAll(() => {
    globalThis.fetch = originalFetch;
  });

  test("passes an abort signal to fetch", async () => {
    const response = new Response("ok");
    fetchMock.mockResolvedValue(response);

    await expect(fetchWithTimeout(url, {}, "Test")).resolves.toBe(response);
    expect(fetchMock.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
  });

  test("rejects with a clear error when the request hangs", async () => {
    fetchMock.mockImplementation(
      (_input: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener("abort", () =>
            reject(init.signal?.reason),
          );
        }),
    );

    await expect(fetchWithTimeout(url, {}, "Test", 10)).rejects.toThrow(
      new Error("Test request timed out after 10ms"),
    );
  });

  test("keeps a non-timeout fetch failure", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(fetchWithTimeout(url, {}, "Test")).rejects.toThrow(
      new TypeError("Failed to fetch"),
    );
  });

  test("preserves cancellation error when aborted by external signal", async () => {
    const controller = new AbortController();
    const cancelReason = new Error("cancelled");
    fetchMock.mockImplementation(
      (_input: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener("abort", () =>
            reject(init.signal?.reason),
          );
        }),
    );

    const pending = fetchWithTimeout(url, {}, "Test", 1000, controller.signal);
    controller.abort(cancelReason);

    await expect(pending).rejects.toBe(cancelReason);
  });
});

describe("createInactivityTimeout", () => {
  test("aborts with a timeout error after inactivity", async () => {
    const inactivity = createInactivityTimeout("Stream", 20);
    try {
      await new Promise<void>((resolve) => {
        inactivity.signal.addEventListener("abort", () => resolve(), {
          once: true,
        });
      });

      expect(inactivity.isTimedOut()).toBe(true);
      expect(inactivity.signal.reason).toEqual(
        new Error("Stream request timed out after 20ms"),
      );
    } finally {
      inactivity.clear();
    }
  });

  test("resets the deadline on touch", async () => {
    const inactivity = createInactivityTimeout("Stream", 40);
    try {
      await new Promise((resolve) => setTimeout(resolve, 25));
      inactivity.touch();
      await new Promise((resolve) => setTimeout(resolve, 25));

      expect(inactivity.signal.aborted).toBe(false);
      expect(inactivity.isTimedOut()).toBe(false);
    } finally {
      inactivity.clear();
    }
  });

  test("aborts without marking timeout when the external signal aborts", () => {
    const external = new AbortController();
    const reason = new Error("user cancelled");
    const inactivity = createInactivityTimeout("Stream", 1000, external.signal);

    external.abort(reason);

    expect(inactivity.signal.aborted).toBe(true);
    expect(inactivity.isTimedOut()).toBe(false);
    expect(inactivity.signal.reason).toBe(reason);
    inactivity.clear();
  });
});

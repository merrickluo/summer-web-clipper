import { describe, expect, it, jest } from "@jest/globals";
import {
  createDocumentRefresher,
  refreshDocumentIfUrlChanged,
  shouldRefreshDocument,
} from "./overlay-refresh";

const fakeClient = () => {
  const calls: (readonly unknown[])[] = [];
  const invalidateQueries = jest.fn(
    async (filters?: { queryKey?: readonly unknown[] }) => {
      calls.push(filters?.queryKey ?? []);
    },
  );
  return { calls, invalidateQueries };
};

const deferredClient = () => {
  const calls: (readonly unknown[])[] = [];
  let release = () => {};
  const invalidateQueries = jest.fn(
    async (filters?: { queryKey?: readonly unknown[] }) => {
      calls.push(filters?.queryKey ?? []);
      await new Promise<void>((resolve) => {
        release = resolve;
      });
    },
  );
  return { calls, invalidateQueries, release: () => release() };
};

describe("shouldRefreshDocument", () => {
  it("is false when the urls are the same", () => {
    expect(shouldRefreshDocument("https://a.example/x", "https://a.example/x")).toBe(
      false,
    );
  });

  it("is true when the urls differ", () => {
    expect(shouldRefreshDocument("https://a.example/x", "https://a.example/y")).toBe(
      true,
    );
  });

  it("is true when the parsed url is undefined", () => {
    expect(shouldRefreshDocument(undefined, "https://a.example/y")).toBe(true);
  });
});

describe("refreshDocumentIfUrlChanged", () => {
  it("returns false and leaves the client untouched at the same url", async () => {
    const client = fakeClient();

    const refreshed = await refreshDocumentIfUrlChanged(
      client,
      "https://a.example/x",
      "https://a.example/x",
    );

    expect(refreshed).toBe(false);
    expect(client.invalidateQueries).not.toHaveBeenCalled();
    expect(client.calls).toEqual([]);
  });

  it("invalidates only the document when the url changed", async () => {
    const client = fakeClient();

    const refreshed = await refreshDocumentIfUrlChanged(
      client,
      "https://a.example/x",
      "https://a.example/y",
    );

    expect(refreshed).toBe(true);
    expect(client.calls).toEqual([["doc"]]);
  });

  it("invalidates only the document when the parsed url is undefined", async () => {
    const client = fakeClient();

    const refreshed = await refreshDocumentIfUrlChanged(
      client,
      undefined,
      "https://a.example/y",
    );

    expect(refreshed).toBe(true);
    expect(client.calls).toEqual([["doc"]]);
  });
});

describe("createDocumentRefresher", () => {
  it("reads the urls on every call", async () => {
    const client = fakeClient();
    const state = { docUrl: "https://a.example/x", currentUrl: "https://a.example/x" };
    const refresh = createDocumentRefresher(
      client,
      () => state.docUrl,
      () => state.currentUrl,
    );

    expect(await refresh()).toBe(false);

    state.currentUrl = "https://a.example/y";

    expect(await refresh()).toBe(true);
    expect(client.calls).toEqual([["doc"]]);
  });

  it("skips calls while a refresh is in flight", async () => {
    const client = deferredClient();
    const refresh = createDocumentRefresher(
      client,
      () => "https://a.example/x",
      () => "https://a.example/y",
    );

    const first = refresh();
    expect(await refresh()).toBe(false);

    client.release();
    expect(await first).toBe(true);
    expect(client.calls).toEqual([["doc"]]);
  });

  it("refreshes again once the in-flight call settled", async () => {
    const client = fakeClient();
    const refresh = createDocumentRefresher(
      client,
      () => "https://a.example/x",
      () => "https://a.example/y",
    );

    expect(await refresh()).toBe(true);
    expect(await refresh()).toBe(true);
    expect(client.calls).toEqual([["doc"], ["doc"]]);
  });

  it("releases the guard when the refresh fails", async () => {
    const invalidateQueries = jest.fn(async () => {
      throw new Error("boom");
    });
    const refresh = createDocumentRefresher(
      { invalidateQueries },
      () => "https://a.example/x",
      () => "https://a.example/y",
    );

    await expect(refresh()).rejects.toThrow("boom");
    await expect(refresh()).rejects.toThrow("boom");
    expect(invalidateQueries).toHaveBeenCalledTimes(2);
  });
});

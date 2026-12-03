import { Doc } from "./readbility";
import {
  AuthCheck,
  buildNote,
  checkAuthToken,
  createNote,
  findClipperPort,
  JOPLIN_PORTS,
  listNotebooks,
  renderTemplate,
  requestAuthToken,
  verifyToken,
  waitForAuth,
} from "./joplin";

const originalFetch = globalThis.fetch;
const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});

afterAll(() => {
  globalThis.fetch = originalFetch;
});

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

const textResponse = (body: string) => new Response(body);

const urlOf = (call: unknown[]) => String(call[0]);

const makeDoc = (overrides: Partial<Doc> = {}): Doc => ({
  title: "Example article",
  byline: "",
  textContent: "full text",
  length: 10,
  excerpt: "",
  siteName: "Example",
  readable: true,
  url: "https://example.com/post",
  language: "en",
  ...overrides,
});

describe("renderTemplate", () => {
  test("replaces every placeholder with the raw value", () => {
    expect(
      renderTemplate("**{title}**\n{summary}\n{url} {url}", {
        title: "A & B",
        summary: "short summary",
        text: "body",
        url: "https://example.com/?a=1&b=2",
      }),
    ).toBe(
      "**A & B**\nshort summary\nhttps://example.com/?a=1&b=2 https://example.com/?a=1&b=2",
    );
  });

  test("renders an empty string for missing values", () => {
    expect(renderTemplate("[{title}]({url})", { url: "" })).toBe("[]()");
  });
});

describe("buildNote", () => {
  test("builds a note with the default markdown template", () => {
    expect(
      buildNote(
        { doc: makeDoc(), summary: "Short summary" },
        { notebookId: "nb1" },
      ),
    ).toEqual({
      title: "Example article",
      body: "Short summary\n\n[Source](https://example.com/post)",
      source_url: "https://example.com/post",
      parent_id: "nb1",
      source_application: "Summer Web Clipper",
    });
  });

  test("uses the configured template", () => {
    expect(
      buildNote(
        { doc: makeDoc(), summary: "Short summary" },
        { notebookId: "nb1", template: "# {title}\n\n{text}" },
      ).body,
    ).toBe("# Example article\n\nfull text");
  });

  test("falls back to a readable title", () => {
    expect(
      buildNote(
        { doc: makeDoc({ title: "  " }), summary: "" },
        { notebookId: "nb1" },
      ).title,
    ).toBe("Untitled note");
  });
});

describe("findClipperPort", () => {
  test("uses the configured port when the clipper answers", async () => {
    fetchMock.mockResolvedValue(textResponse("JoplinClipperServer"));

    await expect(findClipperPort(41200)).resolves.toBe(41200);
    expect(urlOf(fetchMock.mock.calls[0])).toBe("http://127.0.0.1:41200/ping");
  });

  test("scans the default ports when no port is configured", async () => {
    fetchMock.mockImplementation((input: string) =>
      input.includes(`:${JOPLIN_PORTS[2]}/ping`)
        ? Promise.resolve(textResponse("JoplinClipperServer"))
        : Promise.reject(new Error("connection refused")),
    );

    await expect(findClipperPort()).resolves.toBe(JOPLIN_PORTS[2]);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  test("scans again when the configured port is stale", async () => {
    fetchMock.mockImplementation((input: string) =>
      input.includes(`:${JOPLIN_PORTS[0]}/ping`)
        ? Promise.resolve(textResponse("JoplinClipperServer"))
        : Promise.reject(new Error("connection refused")),
    );

    await expect(findClipperPort(41999)).resolves.toBe(JOPLIN_PORTS[0]);
  });

  test("ignores servers that are not Joplin", async () => {
    fetchMock.mockResolvedValue(textResponse("something else"));

    await expect(findClipperPort()).rejects.toThrow(
      "Joplin Web Clipper is not reachable",
    );
  });

  test("throws an actionable error when Joplin is not running", async () => {
    fetchMock.mockRejectedValue(new Error("connection refused"));

    await expect(findClipperPort()).rejects.toThrow(
      "Start Joplin and enable the Web Clipper service",
    );
  });
});

describe("authorization", () => {
  test("asks Joplin for a pairing token", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ auth_token: "pairing" }));

    await expect(requestAuthToken(41184)).resolves.toBe("pairing");
    expect(urlOf(fetchMock.mock.calls[0])).toBe("http://127.0.0.1:41184/auth");
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "POST" });
  });

  test("checks the pairing token without sending it in the clear", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ status: "accepted", token: "real-token" }),
    );

    await expect(checkAuthToken(41184, "pair/ing")).resolves.toEqual({
      status: "accepted",
      token: "real-token",
    });
    expect(urlOf(fetchMock.mock.calls[0])).toBe(
      "http://127.0.0.1:41184/auth/check?auth_token=pair%2Fing",
    );
  });

  test("validates a saved token", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ valid: true }));

    await expect(verifyToken(41184, "saved token")).resolves.toBe(true);
    expect(urlOf(fetchMock.mock.calls[0])).toBe(
      "http://127.0.0.1:41184/auth/check?token=saved%20token",
    );
  });
});

describe("waitForAuth", () => {
  test("returns the token after Joplin accepts the request", async () => {
    const responses: AuthCheck[] = [
      { status: "waiting" },
      { status: "waiting" },
      { status: "accepted", token: "real-token" },
    ];
    const check = jest.fn(() =>
      Promise.resolve(responses.shift() as AuthCheck),
    );
    const sleep = jest.fn(() => Promise.resolve());

    await expect(
      waitForAuth(41184, "pairing", {
        check,
        sleep,
        timeoutMs: 60_000,
        intervalMs: 1_000,
      }),
    ).resolves.toBe("real-token");
    expect(check).toHaveBeenCalledTimes(3);
    expect(sleep).toHaveBeenCalledTimes(2);
  });

  test("stops when Joplin rejects the request", async () => {
    const check = jest.fn(async (): Promise<AuthCheck> => ({
      status: "rejected",
    }));

    await expect(
      waitForAuth(41184, "pairing", {
        check,
        sleep: jest.fn(() => Promise.resolve()),
      }),
    ).rejects.toThrow("Joplin rejected the authorization request");
  });

  test("times out while Joplin waits for the user", async () => {
    let clock = 0;
    const now = () => clock;
    const sleep = jest.fn((ms: number) => {
      clock += ms;
      return Promise.resolve();
    });
    const check = jest.fn(async (): Promise<AuthCheck> => ({
      status: "waiting",
    }));

    await expect(
      waitForAuth(41184, "pairing", {
        check,
        sleep,
        now,
        timeoutMs: 2_500,
        intervalMs: 1_000,
      }),
    ).rejects.toThrow("Timed out waiting for Joplin authorization");
    expect(check).toHaveBeenCalledTimes(3);
  });
});

describe("listNotebooks", () => {
  test("lists all notebooks across pages", async () => {
    fetchMock.mockImplementation((input: string) =>
      input.includes("page=2")
        ? Promise.resolve(
            jsonResponse({ items: [{ id: "b", title: "B" }], has_more: false }),
          )
        : Promise.resolve(
            jsonResponse({ items: [{ id: "a", title: "A" }], has_more: true }),
          ),
    );

    await expect(listNotebooks(41184, "token")).resolves.toEqual([
      { id: "a", title: "A" },
      { id: "b", title: "B" },
    ]);
    expect(urlOf(fetchMock.mock.calls[0])).toContain("/folders?token=token");
    expect(urlOf(fetchMock.mock.calls[0])).toContain("page=1");
    expect(urlOf(fetchMock.mock.calls[1])).toContain("page=2");
  });
});

describe("createNote", () => {
  test("posts the note to the clipper server", async () => {
    const note = {
      title: "Example",
      body: "body",
      source_url: "https://example.com",
      parent_id: "nb1",
      source_application: "Summer Web Clipper",
    };
    fetchMock.mockResolvedValue(jsonResponse({ id: "note-1" }));

    await expect(createNote(41184, "token", note)).resolves.toEqual({
      id: "note-1",
    });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://127.0.0.1:41184/notes?token=token");
    expect(init.method).toBe("POST");
    expect(init.headers).toMatchObject({ "content-type": "application/json" });
    expect(JSON.parse(init.body)).toEqual(note);
  });
});

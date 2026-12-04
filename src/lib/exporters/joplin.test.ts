import { Doc } from "../readbility";
import JoplinExporter from "./joplin";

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

const doc: Doc = {
  title: "Example article",
  byline: "",
  textContent: "full text",
  length: 10,
  excerpt: "",
  siteName: "Example",
  readable: true,
  url: "https://example.com/post",
  language: "en",
};

const routeClipper = () =>
  fetchMock.mockImplementation((input: string) => {
    if (input.endsWith("/ping")) {
      return Promise.resolve(textResponse("JoplinClipperServer"));
    }

    return Promise.resolve(jsonResponse({ id: "note-1" }));
  });

describe("JoplinExporter", () => {
  test("creates a note in the selected notebook", async () => {
    routeClipper();

    await expect(
      JoplinExporter.export(
        { doc, summary: "Short summary" },
        { port: 41184, token: "token", notebookId: "notebook-1" },
      ),
    ).resolves.toEqual({ id: "note-1" });

    const post = fetchMock.mock.calls.find(([input]) =>
      String(input).includes("/notes?"),
    );
    expect(post).toBeDefined();
    expect(String(post?.[0])).toBe(
      "http://127.0.0.1:41184/notes?token=token",
    );
    expect(JSON.parse(post?.[1].body)).toEqual({
      title: "Example article",
      body: "Short summary\n\n[Source](https://example.com/post)",
      source_url: "https://example.com/post",
      parent_id: "notebook-1",
      source_application: "Summer Web Clipper",
    });
  });

  test("fails before any request when the token is missing", async () => {
    await expect(
      JoplinExporter.export({ doc, summary: "" }, { notebookId: "notebook-1" }),
    ).rejects.toThrow("Joplin is not connected");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("asks for a notebook when none is selected", async () => {
    await expect(
      JoplinExporter.export({ doc, summary: "" }, { token: "token" }),
    ).rejects.toThrow("Choose a Joplin notebook");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("reports a rejected token", async () => {
    fetchMock.mockImplementation((input: string) =>
      input.endsWith("/ping")
        ? Promise.resolve(textResponse("JoplinClipperServer"))
        : Promise.resolve(new Response("Invalid token", { status: 403 })),
    );

    await expect(
      JoplinExporter.export(
        { doc, summary: "" },
        { port: 41184, token: "stale", notebookId: "notebook-1" },
      ),
    ).rejects.toThrow("Joplin note creation request failed (403)");
  });
});

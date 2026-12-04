import { Doc } from "../readbility";
import ObsidianExporter from "./obsidian";

const createTabMock = jest.fn();

beforeEach(() => {
  createTabMock.mockReset();
  createTabMock.mockResolvedValue({});
  (globalThis as any).chrome = {
    tabs: {
      create: createTabMock,
    },
  };
});

afterEach(() => {
  delete (globalThis as any).chrome;
});

const doc: Doc = {
  title: "Example: Article?",
  byline: "Author",
  textContent: "Full text",
  length: 9,
  excerpt: "",
  siteName: "Example",
  readable: true,
  url: "https://example.com/post",
  language: "en",
};

describe("ObsidianExporter", () => {
  test("returns clipboard text and URI without opening a tab in clipboard mode", async () => {
    const result = await ObsidianExporter.export(
      { doc, summary: "Short summary" },
      { vault: "Notes", folder: "Clippings", useClipboard: true },
    );

    expect(createTabMock).not.toHaveBeenCalled();
    expect(result.clipboardText).toContain("Short summary");
    expect(result.clipboardText).toContain("source: https://example.com/post");
    expect(result.openUrl).toBe(
      "obsidian://new?vault=Notes&file=Clippings%2FExample%20Article&clipboard=true",
    );
  });

  test("opens the obsidian URI directly when clipboard mode is disabled", async () => {
    const result = await ObsidianExporter.export(
      { doc, summary: "Short summary" },
      {
        vault: "Notes",
        template: "{{summary}}",
        useClipboard: false,
      },
    );

    expect(result.clipboardText).toBeUndefined();
    expect(result.openUrl).toBe(
      "obsidian://new?vault=Notes&name=Example%20Article&content=Short%20summary",
    );
    expect(createTabMock).toHaveBeenCalledWith({
      url: result.openUrl,
    });
  });
});

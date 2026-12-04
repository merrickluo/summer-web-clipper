import { executeExport } from "./export-client";
import { Doc } from "./readbility";

const doc: Doc = {
  title: "Example",
  byline: "",
  textContent: "Body",
  length: 4,
  excerpt: "",
  siteName: "Example",
  readable: true,
  url: "https://example.com",
  language: "en",
};

describe("executeExport", () => {
  test("sends only the export message when no clipboard handoff is returned", async () => {
    const send = jest.fn().mockResolvedValue({ openUrl: "obsidian://new?name=Example&content=Hi" });
    const copy = jest.fn();

    await executeExport(
      { exporterId: "obsidian", doc, summary: "Hi" },
      { send, copy },
    );

    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({
      action: "export",
      payload: { exporterId: "obsidian", doc, summary: "Hi" },
    });
    expect(copy).not.toHaveBeenCalled();
  });

  test("copies clipboard text before opening the returned URI", async () => {
    const events: string[] = [];
    const send = jest.fn().mockImplementation(async (msg) => {
      events.push(`send:${msg.action}`);
      if (msg.action === "export") {
        return {
          clipboardText: "Rendered note",
          openUrl: "obsidian://new?name=Example&clipboard=true",
        };
      }
      return undefined;
    });
    const copy = jest.fn().mockImplementation(async () => {
      events.push("copy");
    });

    await executeExport(
      { exporterId: "obsidian", doc, summary: "Hi" },
      { send, copy },
    );

    expect(events).toEqual(["send:export", "copy", "send:open_url"]);
    expect(copy).toHaveBeenCalledWith("Rendered note");
    expect(send).toHaveBeenNthCalledWith(2, {
      action: "open_url",
      payload: { url: "obsidian://new?name=Example&clipboard=true" },
    });
  });

  test("does not open the URI if writing to clipboard fails", async () => {
    const send = jest.fn().mockResolvedValue({
      clipboardText: "Rendered note",
      openUrl: "obsidian://new?name=Example&clipboard=true",
    });
    const copy = jest.fn().mockRejectedValue(new Error("denied"));

    await expect(
      executeExport(
        { exporterId: "obsidian", doc, summary: "Hi" },
        { send, copy },
      ),
    ).rejects.toThrow("Failed to copy note to clipboard");

    expect(send).toHaveBeenCalledTimes(1);
  });
});

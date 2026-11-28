import { toggleOrInjectContent } from "./browser";

describe("toggleOrInjectContent", () => {
  const sendMessageMock = jest.fn();
  const executeScriptMock = jest.fn();
  const insertCSSMock = jest.fn();

  beforeEach(() => {
    sendMessageMock.mockReset();
    executeScriptMock.mockReset();
    insertCSSMock.mockReset();
    (globalThis as any).chrome = {
      tabs: { sendMessage: sendMessageMock },
      scripting: {
        executeScript: executeScriptMock,
        insertCSS: insertCSSMock,
      },
    };
  });

  afterEach(() => {
    delete (globalThis as any).chrome;
  });

  test("toggles the overlay when the content script responds", async () => {
    sendMessageMock.mockResolvedValue({ type: "success" });

    await expect(toggleOrInjectContent(42)).resolves.toBe("toggled");

    expect(sendMessageMock).toHaveBeenCalledWith(42, {
      action: "toggle_overlay",
    });
    expect(insertCSSMock).not.toHaveBeenCalled();
    expect(executeScriptMock).not.toHaveBeenCalled();
  });

  test("injects the content styles and script when no content script responds", async () => {
    sendMessageMock.mockRejectedValue(
      new Error("Could not establish connection. Receiving end does not exist."),
    );
    insertCSSMock.mockResolvedValue(undefined);
    executeScriptMock.mockResolvedValue([]);

    await expect(toggleOrInjectContent(42)).resolves.toBe("injected");

    expect(insertCSSMock).toHaveBeenCalledWith({
      target: { tabId: 42 },
      files: ["dist/content.css"],
    });
    expect(executeScriptMock).toHaveBeenCalledWith({
      target: { tabId: 42 },
      files: ["dist/content.js"],
    });
    expect(insertCSSMock.mock.invocationCallOrder[0]).toBeLessThan(
      executeScriptMock.mock.invocationCallOrder[0],
    );
  });
});

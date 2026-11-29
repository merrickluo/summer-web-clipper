import { sendMessage } from "./browser";

describe("sendMessage", () => {
  const runtimeSendMessageMock = jest.fn();

  beforeEach(() => {
    runtimeSendMessageMock.mockReset();
    (globalThis as any).chrome = {
      runtime: { sendMessage: runtimeSendMessageMock },
    };
  });

  afterEach(() => {
    delete (globalThis as any).chrome;
  });

  test("sends a background message directly", async () => {
    const payload = { title: "Example" };
    runtimeSendMessageMock.mockResolvedValue({
      type: "success",
      payload: "ok",
    });

    await expect(sendMessage({ action: "summarize", payload })).resolves.toBe(
      "ok",
    );

    expect(runtimeSendMessageMock).toHaveBeenCalledWith({
      action: "summarize",
      payload,
    });
  });

  test("throws on an error response", async () => {
    runtimeSendMessageMock.mockResolvedValue({
      type: "error",
      payload: "provider failed",
    });

    await expect(sendMessage({ action: "export", payload: {} })).rejects.toThrow(
      "provider failed",
    );
  });
});

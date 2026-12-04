import {
  createOptionsButton,
  onLocalStorageChanged,
  requestHostPermissions,
  streamSummary,
  SUMMARIZE_PORT_NAME,
  toggleOrInjectContent,
} from "./browser";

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

  test("injects only the content script when no content script responds", async () => {
    sendMessageMock.mockRejectedValue(
      new Error("Could not establish connection. Receiving end does not exist."),
    );
    executeScriptMock.mockResolvedValue([]);

    await expect(toggleOrInjectContent(42)).resolves.toBe("injected");

    expect(insertCSSMock).not.toHaveBeenCalled();
    expect(executeScriptMock).toHaveBeenCalledWith({
      target: { tabId: 42 },
      files: ["dist/content.js"],
    });
  });
});

describe("createOptionsButton", () => {
  const removeMock = jest.fn();
  const createMock = jest.fn();
  const addListenerMock = jest.fn();
  const hasListenerMock = jest.fn();
  const openOptionsPageMock = jest.fn();
  const listeners = new Set<() => void>();

  beforeEach(() => {
    listeners.clear();
    removeMock.mockReset();
    createMock.mockReset();
    addListenerMock.mockReset();
    hasListenerMock.mockReset();
    openOptionsPageMock.mockReset();

    addListenerMock.mockImplementation((listener: () => void) => {
      listeners.add(listener);
    });
    hasListenerMock.mockImplementation((listener: () => void) =>
      listeners.has(listener),
    );

    (globalThis as any).chrome = {
      runtime: { openOptionsPage: openOptionsPageMock },
    };
    (globalThis as any).browser = {
      menus: {
        create: createMock,
        remove: removeMock,
        onClicked: {
          addListener: addListenerMock,
          hasListener: hasListenerMock,
        },
      },
    };
  });

  afterEach(() => {
    delete (globalThis as any).chrome;
    delete (globalThis as any).browser;
  });

  test("recreates the menu when it is missing", async () => {
    removeMock.mockRejectedValue(new Error("Could not find menu item"));

    await expect(createOptionsButton()).resolves.toBeUndefined();

    expect(removeMock).toHaveBeenCalledWith("open_settings");
    expect(createMock).toHaveBeenCalledWith({
      id: "open_settings",
      title: "Options",
      contexts: ["action"],
    });
  });

  test("removes the existing menu before creating it", async () => {
    removeMock.mockResolvedValue(undefined);

    await createOptionsButton();

    expect(removeMock.mock.invocationCallOrder[0]).toBeLessThan(
      createMock.mock.invocationCallOrder[0],
    );
  });

  test("registers a single click handler that opens the options page", async () => {
    removeMock.mockRejectedValue(new Error("Could not find menu item"));

    await createOptionsButton();
    await createOptionsButton();

    expect(addListenerMock).toHaveBeenCalledTimes(1);

    addListenerMock.mock.calls[0][0]();
    expect(openOptionsPageMock).toHaveBeenCalledTimes(1);
  });

  test("does nothing without the menus API", async () => {
    delete (globalThis as any).browser;

    await expect(createOptionsButton()).resolves.toBeUndefined();

    expect(createMock).not.toHaveBeenCalled();
    expect(addListenerMock).not.toHaveBeenCalled();
  });
});

describe("onLocalStorageChanged", () => {
  const addListener = jest.fn();
  const removeListener = jest.fn();

  beforeEach(() => {
    addListener.mockReset();
    removeListener.mockReset();
    (globalThis as any).chrome = {
      storage: {
        onChanged: {
          addListener,
          removeListener,
        },
      },
    };
  });

  afterEach(() => {
    delete (globalThis as any).chrome;
  });

  test("invokes callback only for local storage changes and unsubscribes on cleanup", () => {
    const callback = jest.fn();
    const unsubscribe = onLocalStorageChanged(callback);

    expect(addListener).toHaveBeenCalledTimes(1);
    const listener = addListener.mock.calls[0][0];

    listener({ selectedSummarizer: { newValue: "gemini" } }, "sync");
    expect(callback).not.toHaveBeenCalled();

    listener({ selectedSummarizer: { newValue: "gemini" } }, "local");
    expect(callback).toHaveBeenCalledTimes(1);

    unsubscribe();
    expect(removeListener).toHaveBeenCalledWith(listener);
  });

  test("returns a no-op cleanup when chrome.storage.onChanged is unavailable", () => {
    delete (globalThis as any).chrome;

    const unsubscribe = onLocalStorageChanged(jest.fn());
    expect(() => unsubscribe()).not.toThrow();
  });
});

describe("requestHostPermissions", () => {
  const requestMock = jest.fn();

  beforeEach(() => {
    requestMock.mockReset();
    (globalThis as any).chrome = {
      permissions: { request: requestMock },
    };
  });

  afterEach(() => {
    delete (globalThis as any).chrome;
  });

  test("asks for the given origins", async () => {
    requestMock.mockResolvedValue(true);

    await expect(
      requestHostPermissions(["http://127.0.0.1/*", "http://localhost/*"]),
    ).resolves.toBe(true);
    expect(requestMock).toHaveBeenCalledWith({
      origins: ["http://127.0.0.1/*", "http://localhost/*"],
    });
  });

  test("reports a denied request", async () => {
    requestMock.mockResolvedValue(false);

    await expect(requestHostPermissions(["http://localhost/*"])).resolves.toBe(
      false,
    );
  });

  test("cannot request permissions when the API is missing", async () => {
    delete (globalThis as any).chrome;

    await expect(requestHostPermissions(["http://localhost/*"])).resolves.toBe(
      false,
    );
  });
});

describe("streamSummary", () => {
  type Listener<T = any> = (arg: T) => void;

  const createMockPort = () => {
    const messageListeners = new Set<Listener>();
    const disconnectListeners = new Set<() => void>();
    const postMessage = jest.fn();
    const disconnect = jest.fn();

    const port = {
      name: SUMMARIZE_PORT_NAME,
      postMessage,
      disconnect,
      onMessage: {
        addListener: jest.fn((fn: Listener) => messageListeners.add(fn)),
        removeListener: jest.fn((fn: Listener) => messageListeners.delete(fn)),
      },
      onDisconnect: {
        addListener: jest.fn((fn: () => void) => disconnectListeners.add(fn)),
        removeListener: jest.fn((fn: () => void) =>
          disconnectListeners.delete(fn),
        ),
      },
    };

    return {
      port,
      emitMessage: (msg: unknown) => {
        for (const fn of [...messageListeners]) {
          fn(msg);
        }
      },
      emitDisconnect: () => {
        for (const fn of [...disconnectListeners]) {
          fn();
        }
      },
    };
  };

  let mockPort: ReturnType<typeof createMockPort>;
  const connectMock = jest.fn();

  beforeEach(() => {
    mockPort = createMockPort();
    connectMock.mockReset().mockReturnValue(mockPort.port);
    (globalThis as any).chrome = {
      runtime: {
        connect: connectMock,
        lastError: undefined,
      },
    };
  });

  afterEach(() => {
    delete (globalThis as any).chrome;
  });

  test("forwards streamed chunks and resolves on done", async () => {
    const doc = { title: "Hello", url: "https://example.test" };
    const deltas: string[] = [];

    const pending = streamSummary(doc, {
      onChunk: (delta) => deltas.push(delta),
    });

    expect(connectMock).toHaveBeenCalledWith({ name: SUMMARIZE_PORT_NAME });
    expect(mockPort.port.postMessage).toHaveBeenCalledWith({
      action: "summarize",
      payload: doc,
    });

    mockPort.emitMessage({ type: "chunk", delta: "One " });
    mockPort.emitMessage({ type: "chunk", delta: "two" });
    mockPort.emitMessage({ type: "done", summary: "One two" });

    await expect(pending).resolves.toEqual({ summary: "One two" });
    expect(deltas).toEqual(["One ", "two"]);
    expect(mockPort.port.disconnect).toHaveBeenCalledTimes(1);
  });

  test("rejects on error message and disconnects", async () => {
    const pending = streamSummary({ title: "Hello" });

    mockPort.emitMessage({ type: "error", payload: "bad api key" });

    await expect(pending).rejects.toThrow(new Error("bad api key"));
    expect(mockPort.port.disconnect).toHaveBeenCalledTimes(1);
  });

  test("rejects if the port disconnects before completion", async () => {
    const pending = streamSummary({ title: "Hello" });

    mockPort.emitDisconnect();

    await expect(pending).rejects.toThrow(
      new Error("Summary connection closed unexpectedly before completion."),
    );
  });

  test("disconnects and rejects when aborted by signal", async () => {
    const controller = new AbortController();
    const reason = new Error("aborted");

    const pending = streamSummary({ title: "Hello" }, { signal: controller.signal });
    controller.abort(reason);

    await expect(pending).rejects.toBe(reason);
    expect(mockPort.port.disconnect).toHaveBeenCalledTimes(1);
  });
});

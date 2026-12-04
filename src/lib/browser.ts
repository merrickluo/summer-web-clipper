export interface ContentMessage {
  action: "toggle_overlay";
}

// Firefox exposes its extension API on `browser`; @types/chrome does not declare it.
declare const browser: any;

export interface BackgroundMessage {
  action: "summarize" | "export" | "open_options" | "fetch_models" | "open_url";
  payload?: any;
}

export type MessageResponse = {
  type: "error" | "success";
  payload?: any;
};

type MessageListener = (
  msg: any,
  sender: any,
  sendResponse: (r: MessageResponse) => void
) => void;

export const sendMessage = async (
  message: BackgroundMessage
): Promise<any> => {
  const resp: MessageResponse = await chrome.runtime.sendMessage(message);

  // most of message function here are used for react-query
  // and it requires the function to throw, convert callback
  // result to throw error here
  if (resp.type == "error") {
    throw new Error(resp.payload);
  } else {
    return resp.payload;
  }
};

export const SUMMARIZE_PORT_NAME = "summarize";

export interface SummarizePortRequest {
  action: "summarize";
  payload: unknown;
}

export type SummarizePortMessage =
  | { type: "chunk"; delta: string }
  | { type: "done"; summary: string }
  | { type: "error"; payload: string };

export interface StreamSummaryOptions {
  onChunk?: (delta: string) => void;
  signal?: AbortSignal;
}

export const streamSummary = (
  doc: unknown,
  { onChunk, signal }: StreamSummaryOptions = {},
): Promise<{ summary: string }> => {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
      return;
    }

    const port = chrome.runtime.connect({ name: SUMMARIZE_PORT_NAME });
    let settled = false;

    const cleanup = () => {
      signal?.removeEventListener("abort", handleAbort);
      port.onMessage.removeListener(handleMessage);
      port.onDisconnect.removeListener(handleDisconnect);
    };

    const disconnectQuietly = () => {
      try {
        port.disconnect();
      } catch {
        // Port may already be disconnected.
      }
    };

    const finish = (fn: () => void) => {
      if (settled) {
        return;
      }
      settled = true;
      cleanup();
      fn();
    };

    const handleAbort = () => {
      finish(() => {
        disconnectQuietly();
        reject(signal?.reason ?? new DOMException("Aborted", "AbortError"));
      });
    };

    const handleMessage = (msg: SummarizePortMessage) => {
      if (msg.type === "chunk") {
        onChunk?.(msg.delta);
        return;
      }

      if (msg.type === "done") {
        finish(() => {
          disconnectQuietly();
          resolve({ summary: msg.summary });
        });
        return;
      }

      if (msg.type === "error") {
        finish(() => {
          disconnectQuietly();
          reject(new Error(msg.payload));
        });
      }
    };

    const handleDisconnect = () => {
      const runtimeError = chrome.runtime.lastError?.message;
      finish(() => {
        reject(
          new Error(
            runtimeError ||
              "Summary connection closed unexpectedly before completion.",
          ),
        );
      });
    };

    signal?.addEventListener("abort", handleAbort, { once: true });
    port.onMessage.addListener(handleMessage);
    port.onDisconnect.addListener(handleDisconnect);
    port.postMessage({ action: "summarize", payload: doc } satisfies SummarizePortRequest);
  });
};

export const addMessageListener = (callback: MessageListener) => {
  chrome.runtime.onMessage.addListener(callback);
};

export const addConnectListener = (
  callback: (port: chrome.runtime.Port) => void,
) => {
  chrome.runtime.onConnect.addListener(callback);
};

export const localStorageGet = () => {
  return chrome.storage.local.get();
};

export const localStorageSet = (data: any) => {
  return chrome.storage.local.set(data);
};

export const onLocalStorageChanged = (callback: () => void): (() => void) => {
  const onChanged =
    typeof chrome !== "undefined" ? chrome.storage?.onChanged : undefined;
  if (!onChanged) {
    return () => {};
  }

  const listener = (_changes: Record<string, unknown>, areaName: string) => {
    if (areaName === "local") {
      callback();
    }
  };

  onChanged.addListener(listener);
  return () => onChanged.removeListener(listener);
};

export type InjectionOutcome = "toggled" | "injected";

// Reuse the running content script when possible, otherwise boot it.
export const toggleOrInjectContent = async (
  tabId: number
): Promise<InjectionOutcome> => {
  const message: ContentMessage = { action: "toggle_overlay" };

  try {
    await chrome.tabs.sendMessage(tabId, message);
    return "toggled";
  } catch (e) {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["dist/content.js"],
    });
    return "injected";
  }
};

export const openNewTab = (url: string) => {
  return chrome.tabs.create({ url });
};

export const requestHostPermissions = async (origins: string[]) => {
  if (typeof chrome === "undefined" || !chrome.permissions?.request) {
    return false;
  }

  try {
    return await chrome.permissions.request({ origins });
  } catch {
    return false;
  }
};

const isFirefox = () => {
  if (typeof browser === "undefined") {
    return false;
  }

  return !!browser.menus;
};

const openOptionsPage = () => {
  chrome.runtime.openOptionsPage();
};

// This is workaround for Firefox doesn't show options by default.
// A background restart re-runs this, so the menu is replaced and the
// click handler is registered only once.
export const createOptionsButton = async () => {
  if (!isFirefox()) {
    return;
  }

  const menus = browser.menus;

  if (!menus.onClicked.hasListener(openOptionsPage)) {
    menus.onClicked.addListener(openOptionsPage);
  }

  try {
    await menus.remove("open_settings");
  } catch (e) {
    // Firefox rejects when the menu is not there yet.
  }

  await menus.create({
    id: "open_settings",
    title: "Options",
    contexts: ["action"],
  });
};

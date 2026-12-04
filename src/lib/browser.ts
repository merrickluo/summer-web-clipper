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

export const addMessageListener = (callback: MessageListener) => {
  chrome.runtime.onMessage.addListener(callback);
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

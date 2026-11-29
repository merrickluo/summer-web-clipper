export interface ContentMessage {
  action: "parse_document" | "open_url" | "toggle_overlay";
  payload?: any;
}

// Firefox exposes its extension API on `browser`; @types/chrome does not declare it.
declare const browser: any;

export interface BackgroundMessage {
  action: "summarize" | "export" | "fetch_youtube_transcript";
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

type Message =
  | { to: "current_tab"; message: ContentMessage }
  | { to: "background"; message: BackgroundMessage };

export const sendMessage = async (target: Message): Promise<any> => {
  let resp: MessageResponse;

  switch (target.to) {
    case "current_tab":
      const tab = await getCurrentTab();
      resp = await chrome.tabs.sendMessage(tab.id!, target.message);
      break;
    case "background":
      resp = await chrome.runtime.sendMessage(target.message);
      break;
  }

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

// only main frame, current tab
export const injectContentScript = async () => {
  const tab = await getCurrentTab();

  return await chrome.scripting.executeScript({
    target: { tabId: tab.id! },
    files: ["dist/content.js"],
  });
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
    await chrome.scripting.insertCSS({
      target: { tabId },
      files: ["dist/content.css"],
    });
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["dist/content.js"],
    });
    return "injected";
  }
};

export const openNewTab = (url: string) => {
  chrome.tabs.create({ url });
};

const getCurrentTab = async () => {
  const [tab] = await chrome.tabs.query({
    active: true,
    lastFocusedWindow: true,
  });

  return tab;
};

const isFirefox = () => {
  if (typeof browser === "undefined") {
    return false;
  }

  return !!browser.menus;
};

// This is workaround for Firefox doesn't show options by default.
export const createOptionsButton = () => {
  if (!isFirefox()) {
    return;
  }

  let r = browser.menus.create({
    id: "open_settings",
    title: "Options",
    contexts: ["action"],
  });

  browser.menus.onClicked.addListener(() => {
    chrome.runtime.openOptionsPage();
  });
};

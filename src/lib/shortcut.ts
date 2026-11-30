export type BrowserKind = "chrome" | "firefox";

export const detectBrowser = (ua: string): BrowserKind => {
  return ua.includes("Firefox/") ? "firefox" : "chrome";
};

export const isMac = (ua: string): boolean => {
  return /Mac|iPhone|iPad|iPod/.test(ua);
};

export const platformShortcut = (ua: string): string => {
  const modifier = isMac(ua) ? "Command" : "Ctrl";
  const chord = detectBrowser(ua) === "firefox" ? "Alt" : "Shift";
  return `${modifier}+${chord}+S`;
};

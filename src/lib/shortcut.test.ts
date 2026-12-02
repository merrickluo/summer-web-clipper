import { detectBrowser, isMac, platformShortcut } from "./shortcut";

const CHROME_MAC =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const CHROME_LINUX =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const FIREFOX_MAC =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:133.0) Gecko/20100101 Firefox/133.0";
const FIREFOX_LINUX =
  "Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0";

describe("detectBrowser", () => {
  test("treats Firefox user agents as firefox", () => {
    expect(detectBrowser(FIREFOX_LINUX)).toBe("firefox");
  });

  test("treats everything else as chrome", () => {
    expect(detectBrowser(CHROME_MAC)).toBe("chrome");
    expect(detectBrowser("")).toBe("chrome");
  });
});

describe("isMac", () => {
  test("detects mac platforms", () => {
    expect(isMac(CHROME_MAC)).toBe(true);
    expect(isMac(CHROME_LINUX)).toBe(false);
  });
});

describe("platformShortcut", () => {
  test.each([
    ["Chrome on macOS", CHROME_MAC, "Command+Shift+S"],
    ["Chrome on Linux", CHROME_LINUX, "Ctrl+Shift+S"],
    ["Firefox on macOS", FIREFOX_MAC, "Command+Alt+S"],
    ["Firefox on Linux", FIREFOX_LINUX, "Ctrl+Alt+S"],
  ])("%s", (_name, ua, expected) => {
    expect(platformShortcut(ua)).toBe(expected);
  });
});

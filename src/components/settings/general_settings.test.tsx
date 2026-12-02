import { renderToStaticMarkup } from "react-dom/server";

import GeneralSettings from "./general_settings";

const render = () =>
  renderToStaticMarkup(<GeneralSettings settings={{}} dispatch={jest.fn()} />);

const originalNavigator = Object.getOwnPropertyDescriptor(
  globalThis,
  "navigator",
);

const setUserAgent = (userAgent: string) => {
  Object.defineProperty(globalThis, "navigator", {
    value: { userAgent },
    configurable: true,
  });
};

afterEach(() => {
  if (originalNavigator) {
    Object.defineProperty(globalThis, "navigator", originalNavigator);
  } else {
    Reflect.deleteProperty(globalThis, "navigator");
  }
});

describe("GeneralSettings shortcut row", () => {
  test("shows the Chrome shortcut on macOS", () => {
    setUserAgent(
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    );

    const html = render();

    expect(html).toContain("Keyboard shortcut");
    expect(html).toContain("Command+Shift+S");
  });

  test("shows the Firefox shortcut on Linux", () => {
    setUserAgent(
      "Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0",
    );

    const html = render();

    expect(html).toContain("Keyboard shortcut");
    expect(html).toContain("Ctrl+Alt+S");
  });
});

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

describe("GeneralSettings summary language", () => {
  test("renders the language select defaulting to follow the article", () => {
    const html = render();

    expect(html).toContain("Summary Language");
    expect(html).toContain('<option value="">Follow article</option>');
    expect(html).toContain("English");
  });

  test("keeps a stored summary language selected", () => {
    const html = renderToStaticMarkup(
      <GeneralSettings
        settings={{ general: { language: "zh" } }}
        dispatch={jest.fn()}
      />,
    );

    expect(html).toContain('<option value="zh" selected="">');
  });
});

describe("GeneralSettings input word limit", () => {
  test("renders the default word limit with its unit", () => {
    const html = render();

    expect(html).toContain("Input Word Limit");
    expect(html).toContain('id="summary-word-limit"');
    expect(html).toContain('value="20000"');
    expect(html).toContain(">words</span>");
  });

  test("shows a stored custom word limit and preserves 0 for no limit", () => {
    const custom = renderToStaticMarkup(
      <GeneralSettings
        settings={{ general: { wordLimit: 5000 } }}
        dispatch={jest.fn()}
      />,
    );
    expect(custom).toContain('value="5000"');

    const unlimited = renderToStaticMarkup(
      <GeneralSettings
        settings={{ general: { wordLimit: 0 } }}
        dispatch={jest.fn()}
      />,
    );
    expect(unlimited).toContain('id="summary-word-limit"');
    expect(unlimited).toContain('value="0"');
  });
});

describe("GeneralSettings streaming toggle", () => {
  test("renders the stream response toggle unchecked by default", () => {
    const html = render();

    expect(html).toContain('id="stream-response"');
    expect(html).toContain("Stream Response");
    expect(html).not.toMatch(/<input[^>]*id="stream-response"[^>]*checked=""/);
  });

  test("reflects enabled stream setting", () => {
    const html = renderToStaticMarkup(
      <GeneralSettings
        settings={{ general: { stream: true } }}
        dispatch={jest.fn()}
      />,
    );

    expect(html).toMatch(/<input[^>]*id="stream-response"[^>]*checked=""/);
  });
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

import { renderToStaticMarkup } from "react-dom/server";

import Root from "./root";

describe("Root header controls", () => {
  test("exposes settings next to the close button in keyboard order", () => {
    const html = renderToStaticMarkup(<Root />);

    expect(html).toContain('aria-label="Open settings"');
    expect(html).toContain('aria-label="Close summary panel"');
    expect(html.indexOf('aria-label="Open settings"')).toBeLessThan(
      html.indexOf('aria-label="Close summary panel"'),
    );
  });

  test("exposes a collapse control before settings and close", () => {
    const html = renderToStaticMarkup(<Root />);

    expect(html).toContain('aria-label="Collapse panel"');
    expect(html.indexOf('aria-label="Collapse panel"')).toBeLessThan(
      html.indexOf('aria-label="Open settings"'),
    );
  });
});

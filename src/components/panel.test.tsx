import { renderToStaticMarkup } from "react-dom/server";

import Panel, { PanelBody, PanelFooter } from "./panel";

describe("Panel layout", () => {
  test("panel is a column that keeps its own height", () => {
    const html = renderToStaticMarkup(<Panel>content</Panel>);

    expect(html).toContain("flex");
    expect(html).toContain("flex-col");
    expect(html).toContain("h-full");
    expect(html).toContain("overflow-hidden");
  });

  test("body is the only scrolling region", () => {
    const html = renderToStaticMarkup(<PanelBody>summary</PanelBody>);

    expect(html).toContain("min-h-0");
    expect(html).toContain("flex-1");
    expect(html).toContain("overflow-y-auto");
  });

  test("footer keeps its size when content is long", () => {
    const html = renderToStaticMarkup(<PanelFooter>actions</PanelFooter>);

    expect(html).toContain("shrink-0");
  });
});

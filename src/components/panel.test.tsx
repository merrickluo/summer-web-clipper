import { renderToStaticMarkup } from "react-dom/server";

import Panel, { PanelBody, PanelFooter } from "./panel";

describe("Panel layout", () => {
  test("panel is a column that keeps its own height", () => {
    const html = renderToStaticMarkup(<Panel>content</Panel>);

    expect(html).toContain("swc:flex");
    expect(html).toContain("swc:flex-col");
    expect(html).toContain("swc:h-full");
    expect(html).toContain("swc:overflow-hidden");
  });

  test("body is the only scrolling region", () => {
    const html = renderToStaticMarkup(<PanelBody>summary</PanelBody>);

    expect(html).toContain("swc:min-h-0");
    expect(html).toContain("swc:flex-1");
    expect(html).toContain("swc:overflow-y-auto");
  });

  test("footer keeps its size when content is long", () => {
    const html = renderToStaticMarkup(<PanelFooter>actions</PanelFooter>);

    expect(html).toContain("swc:shrink-0");
  });
});

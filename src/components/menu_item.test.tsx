import { renderToStaticMarkup } from "react-dom/server";

import MenuItem from "./menu_item";

const render = (props: Partial<Parameters<typeof MenuItem>[0]> = {}) =>
  renderToStaticMarkup(
    <MenuItem title="Summary" icon={<svg />} {...props} />,
  );

describe("MenuItem", () => {
  test("is a keyboard reachable tab", () => {
    const html = render({ selected: true });

    expect(html).toContain("<button");
    expect(html).toContain('type="button"');
    expect(html).toContain('role="tab"');
    expect(html).toContain('aria-selected="true"');
    expect(html).not.toContain("<h1");
  });

  test("marks unselected tabs", () => {
    expect(render({ selected: false })).toContain('aria-selected="false"');
  });
});

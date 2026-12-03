import { renderToStaticMarkup } from "react-dom/server";

import OrgModeSettings from "./orgmode";

const render = () =>
  renderToStaticMarkup(<OrgModeSettings settings={{}} dispatch={jest.fn()} />);

describe("OrgModeSettings", () => {
  test("renders a static label for the template textarea with double-brace placeholders", () => {
    const html = render();

    expect(html).toContain('for="template"');
    expect(html).not.toContain("floating-label");
    expect(html).toContain("ref={{url}}&amp;title={{title}}&amp;body={{summary}}");
  });

  test("documents the supported template variables inline", () => {
    const html = render();

    expect(html).toContain("{{url}}");
    expect(html).toContain("{{title}}");
    expect(html).toContain("{{text}}");
    expect(html).toContain("{{summary}}");
  });
});

import { renderToStaticMarkup } from "react-dom/server";

import OrgModeSettings from "./orgmode";

const render = () =>
  renderToStaticMarkup(<OrgModeSettings settings={{}} dispatch={jest.fn()} />);

describe("OrgModeSettings", () => {
  test("keeps the template label clear of the fieldset legend", () => {
    expect(render()).toContain('class="swc:floating-label swc:mt-4"');
  });

  test("documents the supported template variables inline", () => {
    const html = render();

    expect(html).toContain("{{url}}");
    expect(html).toContain("{{title}}");
    expect(html).toContain("{{text}}");
    expect(html).toContain("{{summary}}");
  });
});

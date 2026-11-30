import { renderToStaticMarkup } from "react-dom/server";

import ExportSettings from "./export_settings";

const render = () =>
  renderToStaticMarkup(<ExportSettings settings={{}} dispatch={jest.fn()} />);

describe("ExportSettings", () => {
  test("renders the exporter dropdown as a daisyUI select", () => {
    const html = render();

    expect(html).toContain('<label class="swc:select swc:w-full">');
    expect(html).toContain("<select");
    expect(html).toContain('id="exporters"');
  });
});

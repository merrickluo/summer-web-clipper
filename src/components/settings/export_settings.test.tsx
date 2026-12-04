import { renderToStaticMarkup } from "react-dom/server";

import ExportSettings from "./export_settings";

const render = () =>
  renderToStaticMarkup(<ExportSettings settings={{}} dispatch={jest.fn()} />);

describe("ExportSettings", () => {
  test("renders the exporter dropdown without a dummy placeholder option", () => {
    const html = render();

    expect(html).toContain('for="exporters"');
    expect(html).toContain("<select");
    expect(html).toContain('id="exporters"');
    expect(html).toContain("select w-full");
    expect(html).not.toContain("Select exporter");
    expect(html).toContain('<option value="obsidian">Obsidian</option>');
  });
});

import { renderToStaticMarkup } from "react-dom/server";

import ExportSettings from "./export_settings";

const render = (settings = {}) =>
  renderToStaticMarkup(
    <ExportSettings settings={settings} dispatch={jest.fn()} />,
  );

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

  test("renders an enable toggle for the selected exporter", () => {
    const disabledHtml = render();
    expect(disabledHtml).toContain('id="exporter-enabled"');
    expect(disabledHtml).toContain("Enable Org Mode");
    expect(disabledHtml).not.toMatch(/id="exporter-enabled"[^>]*checked=""/);

    const enabledHtml = render({
      exporters: { orgmode: { enabled: true } },
    });
    expect(enabledHtml).toMatch(/id="exporter-enabled"[^>]*checked=""/);
  });
});

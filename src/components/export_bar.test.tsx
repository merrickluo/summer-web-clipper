import { renderToStaticMarkup } from "react-dom/server";

import ExportBar from "./export_bar";

const OrgIcon = () => <svg />;

const exporters = [
  { id: "orgmode", name: "Org Mode", Icon: OrgIcon },
  { id: "obsidian", name: "Obsidian", Icon: OrgIcon },
];

const render = (
  props: Partial<Parameters<typeof ExportBar>[0]> = {},
): string =>
  renderToStaticMarkup(
    <ExportBar exporters={exporters} onExport={() => {}} {...props} />,
  );

describe("ExportBar", () => {
  test("labels every exporter button", () => {
    const html = render();

    expect(html).toContain('aria-label="Save to Org Mode"');
    expect(html).toContain('aria-label="Save to Obsidian"');
  });

  test("disables export while an export is pending", () => {
    const html = render({ pendingExporterId: "orgmode" });

    expect(html.match(/disabled=""/g) ?? []).toHaveLength(2);
    expect(html).toContain("Saving to Org Mode");
  });

  test("announces the result of an export", () => {
    const html = render({
      status: { type: "success", message: "Saved to Org Mode" },
    });

    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("Saved to Org Mode");
  });

  test("shows failures with an error tone", () => {
    const html = render({
      status: { type: "error", message: "missing org mode export template" },
    });

    expect(html).toContain("missing org mode export template");
    expect(html).toContain("text-red-600");
  });

  test("uses a readable label color", () => {
    const html = render();

    expect(html).toContain("text-gray-500");
    expect(html).not.toContain("text-gray-300");
  });

  test("shows a configure prompt when no exporters are enabled", () => {
    const html = render({ exporters: [], onOpenSettings: () => {} });

    expect(html).toContain("No exporters enabled.");
    expect(html).toContain("Configure");
    expect(html).not.toContain("Save clip to...");
  });

  test("renders an empty placeholder while loading settings", () => {
    const html = render({ exporters: [], loading: true });

    expect(html).not.toContain("No exporters enabled.");
    expect(html).not.toContain("Save clip to...");
  });
});

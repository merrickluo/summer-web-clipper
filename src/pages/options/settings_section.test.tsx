import { renderToStaticMarkup } from "react-dom/server";

import { SettingsSection } from "./settings_section";

describe("SettingsSection", () => {
  test("renders an anchored section with its own heading", () => {
    const html = renderToStaticMarkup(
      <SettingsSection
        id="summary"
        title="Summary"
        description="Choose an AI provider and configure model access."
      >
        <div>content</div>
      </SettingsSection>,
    );

    expect(html).toContain('id="summary"');
    expect(html).toContain('aria-labelledby="summary-heading"');
    expect(html).toContain('id="summary-heading"');
    expect(html).toContain("<h2");
    expect(html).toContain("Choose an AI provider and configure model access.");
    expect(html).toContain("content");
    expect(html).toContain("scroll-mt");
  });
});

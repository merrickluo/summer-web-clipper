import { renderToStaticMarkup } from "react-dom/server";

import { FormField, SettingRow, SettingsCard } from "./settings_layout";

describe("SettingsCard", () => {
  test("renders title, description, optional action, and children", () => {
    const html = renderToStaticMarkup(
      <SettingsCard
        title="Summarization"
        description="Control how summaries are generated."
        action={<button type="button">Reset</button>}
      >
        <div>Body content</div>
      </SettingsCard>,
    );

    expect(html).toContain("Summarization");
    expect(html).toContain("Control how summaries are generated.");
    expect(html).toContain("Reset");
    expect(html).toContain("Body content");
  });
});

describe("SettingRow", () => {
  test("renders label, optional description, and control", () => {
    const html = renderToStaticMarkup(
      <SettingRow
        label="Summary Language"
        description="Language used for generated summaries."
        htmlFor="summary-language"
      >
        <select id="summary-language" />
      </SettingRow>,
    );

    expect(html).toContain('for="summary-language"');
    expect(html).toContain("Summary Language");
    expect(html).toContain("Language used for generated summaries.");
    expect(html).toContain('id="summary-language"');
  });
});

describe("FormField", () => {
  test("renders a static label, control, and optional hint", () => {
    const html = renderToStaticMarkup(
      <FormField
        label="API Key"
        htmlFor="apikey"
        hint={<span>Stored locally.</span>}
      >
        <input id="apikey" type="password" className="input w-full" />
      </FormField>,
    );

    expect(html).toContain('for="apikey"');
    expect(html).toContain("API Key");
    expect(html).toContain("Stored locally.");
    expect(html).not.toContain("floating-label");
  });
});

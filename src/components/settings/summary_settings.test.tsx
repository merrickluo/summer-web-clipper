import { renderToStaticMarkup } from "react-dom/server";

import { DEFAULT_SYSTEM_PROMPT_TEMPLATE } from "@lib/summarizers/utils";
import SummarySettings from "./summary_settings";

const render = () =>
  renderToStaticMarkup(<SummarySettings settings={{}} dispatch={jest.fn()} />);

describe("SummarySettings", () => {
  test("renders the provider dropdown with a static label and daisyUI select", () => {
    const html = render();

    expect(html).toContain('for="summarizers"');
    expect(html).toContain("<select");
    expect(html).toContain('id="summarizers"');
    expect(html).toContain("select w-full");
  });
});

describe("SummarySettings system prompt", () => {
  test("renders the default prompt as an editable textarea", () => {
    const html = render();

    expect(html).toContain("System Prompt");
    expect(html).toContain("<textarea");
    expect(html).toContain(DEFAULT_SYSTEM_PROMPT_TEMPLATE);
    expect(html).toContain("{{language}}");
  });

  test("shows a stored custom prompt", () => {
    const html = renderToStaticMarkup(
      <SummarySettings
        settings={{ general: { systemPrompt: "Custom prompt" } }}
        dispatch={jest.fn()}
      />,
    );

    expect(html).toContain("Custom prompt");
    expect(html).not.toContain(DEFAULT_SYSTEM_PROMPT_TEMPLATE);
  });

  test("offers a way to restore the default prompt", () => {
    expect(render()).toContain("Restore default");
  });
});

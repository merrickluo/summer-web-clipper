import { renderToStaticMarkup } from "react-dom/server";

import SummarySettings from "./summary_settings";

const render = () =>
  renderToStaticMarkup(<SummarySettings settings={{}} dispatch={jest.fn()} />);

describe("SummarySettings", () => {
  test("renders the provider dropdown as a daisyUI select", () => {
    const html = render();

    expect(html).toContain('<label class="swc:select swc:w-full">');
    expect(html).toContain("<select");
    expect(html).toContain('id="summarizers"');
  });
});

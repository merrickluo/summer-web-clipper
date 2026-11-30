import { renderToStaticMarkup } from "react-dom/server";

import IconButton from "./icon_button";

const render = (props: Partial<Parameters<typeof IconButton>[0]> = {}) =>
  renderToStaticMarkup(
    <IconButton label="Close summary panel" {...props}>
      <svg />
    </IconButton>,
  );

describe("IconButton", () => {
  test("renders a button with an accessible name and tooltip", () => {
    const html = render();

    expect(html).toContain("<button");
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-label="Close summary panel"');
    expect(html).toContain('title="Close summary panel"');
  });

  test("exposes a visible focus ring", () => {
    expect(render()).toContain("swc:focus-visible:ring-2");
  });

  test("disables the button when disabled", () => {
    expect(render({ disabled: true })).toContain("disabled");
  });
});

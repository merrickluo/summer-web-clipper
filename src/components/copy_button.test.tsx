import { renderToStaticMarkup } from "react-dom/server";

import CopyButton from "./copy_button";

const render = (text?: string) =>
  renderToStaticMarkup(<CopyButton text={text} />);

describe("CopyButton", () => {
  test("is an enabled icon-only labelled button with a copy action", () => {
    const html = render("A summary.");

    expect(html).toContain("<button");
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-label="Copy summary"');
    expect(html).toContain('title="Copy"');
    expect(html).not.toContain(">Copy<");
    expect(html).not.toContain(" disabled=");
  });

  test("is disabled without a summary", () => {
    expect(render(undefined)).toContain(" disabled=");
  });

  test("exposes a visible focus ring", () => {
    expect(render("A summary.")).toContain("swc:focus-visible:ring-2");
  });
});

import { renderToStaticMarkup } from "react-dom/server";

import CollapsedBadge from "./collapsed_badge";

describe("CollapsedBadge", () => {
  test("renders a keyboard-reachable restore button", () => {
    const html = renderToStaticMarkup(<CollapsedBadge onClick={() => {}} />);

    expect(html).toContain("<button");
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-label="Restore Summer Web Clipper panel"');
  });

  test("exposes a visible focus ring", () => {
    const html = renderToStaticMarkup(<CollapsedBadge onClick={() => {}} />);

    expect(html).toContain("swc:focus-visible:ring-2");
  });

  test("sets an explicit dark text color for dark-mode pages", () => {
    const html = renderToStaticMarkup(<CollapsedBadge onClick={() => {}} />);

    expect(html).toContain("swc:text-gray-900");
  });
});

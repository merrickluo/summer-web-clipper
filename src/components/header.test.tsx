import { renderToStaticMarkup } from "react-dom/server";

import pkg from "../../package.json";

import Header from "./header";

const renderOverlayHeader = () =>
  renderToStaticMarkup(
    <Header subtitle="Summary" actions={<button>action</button>} />,
  );

describe("Header", () => {
  test("overlay header keeps the name and subtitle without a visible version", () => {
    const html = renderOverlayHeader();

    expect(html).toContain(pkg.name);
    expect(html).toContain("Summary");
    expect(html).not.toMatch(new RegExp(`>${pkg.version}<`));
  });

  test("version stays discoverable through a tooltip", () => {
    const html = renderOverlayHeader();

    expect(html).toContain(`title="${pkg.name} ${pkg.version}"`);
  });

  test("title block truncates instead of wrapping into the actions", () => {
    const html = renderOverlayHeader();

    expect(html).toContain("min-w-0");
    expect(html).toContain("truncate");
    expect(html.indexOf(pkg.name)).toBeLessThan(html.indexOf("action"));
  });

  test("makes title and subtitle non-selectable", () => {
    const html = renderOverlayHeader();

    expect(html).toContain("select-none");
  });

  test("options header still shows the version inline", () => {
    const html = renderToStaticMarkup(<Header subtitle="Options" />);

    expect(html).toMatch(new RegExp(`>${pkg.version}<`));
  });

  test("includes dark mode background and border variants", () => {
    const html = renderOverlayHeader();

    expect(html).toContain("bg-white");
    expect(html).toContain("border-gray-300");
    expect(html).toContain("dark:bg-gray-800");
    expect(html).toContain("dark:border-gray-700");
  });
});

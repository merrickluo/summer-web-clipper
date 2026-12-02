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

    expect(html).toContain("swc:min-w-0");
    expect(html).toContain("swc:truncate");
    expect(html.indexOf(pkg.name)).toBeLessThan(html.indexOf("action"));
  });

  test("makes title and subtitle non-selectable", () => {
    const html = renderOverlayHeader();

    expect(html).toContain("swc:select-none");
  });

  test("options header still shows the version inline", () => {
    const html = renderToStaticMarkup(<Header subtitle="Options" />);

    expect(html).toMatch(new RegExp(`>${pkg.version}<`));
  });
});

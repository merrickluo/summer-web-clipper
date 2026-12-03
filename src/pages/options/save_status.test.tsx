import { renderToStaticMarkup } from "react-dom/server";

import { SaveStatus } from "./save_status";

const renderStatus = (props: Parameters<typeof SaveStatus>[0]) =>
  renderToStaticMarkup(<SaveStatus {...props} />);

describe("SaveStatus", () => {
  test("announces successful saves through a polite live region", () => {
    const html = renderStatus({ saving: false, saved: true, error: false });

    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("Saved");
  });

  test("announces pending saves", () => {
    expect(
      renderStatus({ saving: true, saved: false, error: false }),
    ).toContain("Saving…");
  });

  test("announces failed saves", () => {
    expect(
      renderStatus({ saving: false, saved: false, error: true }),
    ).toContain("Save failed");
  });

  test("stays quiet when idle", () => {
    expect(
      renderStatus({ saving: false, saved: false, error: false }),
    ).not.toContain("Saved");
  });
});

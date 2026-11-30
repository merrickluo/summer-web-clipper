import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import SettingWrapper, { SaveStatus } from "./setting_wrapper";
import type { Settings } from "@lib/settings";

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

describe("SettingWrapper", () => {
  const client = new QueryClient({
    defaultOptions: {
      queries: { refetchOnWindowFocus: false, refetchOnMount: false },
    },
  });
  client.setQueryData<Settings>(["settings"], {});

  const render = () =>
    renderToStaticMarkup(
      <QueryClientProvider client={client}>
        <SettingWrapper title="General" Content={() => <div>content</div>} />
      </QueryClientProvider>,
    );

  test("renders exactly one h1 carrying the page title", () => {
    const html = render();

    expect(html.match(/<h1/g) ?? []).toHaveLength(1);
    expect(html).toContain(">General</h1>");
  });

  test("keeps the save status next to the title", () => {
    expect(render()).toContain('role="status"');
  });
});

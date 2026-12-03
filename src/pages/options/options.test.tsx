import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient } from "@tanstack/react-query";

import { Options } from "./options";
import type { Settings } from "@lib/settings";

const seededClient = () => {
  const client = new QueryClient({
    defaultOptions: {
      queries: { refetchOnWindowFocus: false, refetchOnMount: false },
    },
  });
  client.setQueryData<Settings>(["settings"], {});
  return client;
};

const render = () =>
  renderToStaticMarkup(<Options queryClient={seededClient()} />);

describe("Options", () => {
  test("renders exactly one h1 on the page", () => {
    expect(render().match(/<h1/g) ?? []).toHaveLength(1);
  });

  test("exposes the settings sections as tabs, not headings", () => {
    const html = render();

    expect(html).toContain('role="tablist"');
    expect(html).toContain('role="tab"');
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain('aria-selected="false"');
  });

  test("renders the options header without negative margin alignment hacks", () => {
    const html = render();

    expect(html).toContain("Options");
    expect(html).not.toContain('class="-ml-3"');
  });

  test("renders a short description under the section heading", () => {
    const html = render();

    expect(html).toContain("General");
    expect(html).toContain("Configure default clipping and summary behavior.");
  });
});

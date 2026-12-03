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
  test("renders exactly one h1 for the page", () => {
    const html = render();

    expect(html.match(/<h1/g) ?? []).toHaveLength(1);
    expect(html).toContain(">Settings</h1>");
  });

  test("renders every settings section on one continuous page", () => {
    const html = render();

    expect(html).toContain('id="general"');
    expect(html).toContain('id="summary"');
    expect(html).toContain('id="export"');
    expect(html.match(/<h2/g) ?? []).toHaveLength(3);
    expect(html).toContain(">General</h2>");
    expect(html).toContain(">Summary</h2>");
    expect(html).toContain(">Export</h2>");
  });

  test("describes each section", () => {
    const html = render();

    expect(html).toContain("Configure default clipping and summary behavior.");
    expect(html).toContain("Choose an AI provider and configure model access.");
    expect(html).toContain("Configure how summaries and clips are exported.");
  });

  test("links the nav to the section anchors instead of switching tabs", () => {
    const html = render();

    expect(html).toContain('aria-label="Settings sections"');
    expect(html).toContain('href="#general"');
    expect(html).toContain('href="#summary"');
    expect(html).toContain('href="#export"');
    expect(html).not.toContain('role="tab"');
    expect(html).not.toContain('role="tablist"');
  });

  test("marks the section in view for assistive tech", () => {
    expect(render()).toContain('aria-current="true"');
  });

  test("renders without negative margin alignment hacks", () => {
    expect(render()).not.toContain('class="-ml-3"');
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import type { UseQueryResult } from "@tanstack/react-query";

import Summary from "./summary";
import type { SummaryMeta, SummaryResult } from "@lib/summarizers/meta";

const claude: SummaryMeta = {
  id: "claude",
  name: "Claude AI",
  model: "claude-haiku-4-5-20251001",
};

const result = (
  over: Partial<UseQueryResult<SummaryResult>> = {},
): UseQueryResult<SummaryResult> =>
  ({
    data: undefined,
    error: null,
    isFetching: false,
    isFetched: false,
    ...over,
  }) as UseQueryResult<SummaryResult>;

// `meta` is required in the call so a missing provider is spelled out.
const render = ({
  meta,
  summary = result(),
  auto = true,
  streamingText,
}: {
  meta: SummaryMeta | undefined;
  summary?: UseQueryResult<SummaryResult>;
  auto?: boolean;
  streamingText?: string;
}) =>
  renderToStaticMarkup(
    <Summary
      summary={summary}
      auto={auto}
      meta={meta}
      streamingText={streamingText}
    />,
  );

describe("Summary meta line", () => {
  test("shows the provider and model before generation starts", () => {
    const html = render({ meta: claude, auto: false });

    expect(html).toContain("Claude AI \u00b7 claude-haiku-4-5-20251001");
    expect(html).toContain("Auto generation disabled");
  });

  test("shows the provider and model while generating", () => {
    const html = render({ meta: claude, summary: result({ isFetching: true }) });

    expect(html).toContain("Claude AI \u00b7 claude-haiku-4-5-20251001");
    expect(html).toContain("Generating summary");
  });

  test("keeps the meta line when generation fails", () => {
    const html = render({
      meta: claude,
      summary: result({ error: new Error("Claude API request failed (401)") }),
    });

    expect(html).toContain("Claude AI \u00b7 claude-haiku-4-5-20251001");
    expect(html).toContain("Claude API request failed (401)");
  });

  test("shows the current settings model while regenerating over a prior summary", () => {
    const html = render({
      meta: claude,
      summary: result({
        isFetched: true,
        isFetching: true,
        data: { summary: "Old summary." },
      }),
    });

    expect(html).toContain("Claude AI \u00b7 claude-haiku-4-5-20251001");
    expect(html).toContain("Old summary.");
  });

  test("shows the current settings model when a retry fails after a prior summary", () => {
    const html = render({
      meta: claude,
      summary: result({
        isFetched: true,
        error: new Error("Claude API request failed (401)"),
        data: { summary: "Old summary." },
      }),
    });

    expect(html).toContain("Claude AI \u00b7 claude-haiku-4-5-20251001");
    expect(html).toContain("Claude API request failed (401)");
  });
});

describe("Summary states", () => {
  test("asks for a provider when none is selected", () => {
    expect(render({ meta: undefined })).toContain(
      "No summary provider selected, please check the settings.",
    );
  });

  test("renders summary as Markdown", () => {
    const html = render({
      meta: claude,
      summary: result({
        isFetched: true,
        data: {
          summary: "## Key points\n\n- **First** item\n- Second item\n\none\ntwo",
        },
      }),
    });

    expect(html).toContain("<h2");
    expect(html).toContain("Key points</h2>");
    expect(html).toContain("<ul");
    expect(html).toContain("<strong");
    expect(html).toContain("First</strong>");
    expect(html).toContain("one<br/>two");
  });

  test("stacks Open settings left-aligned below the message", () => {
    const html = render({ meta: undefined });

    expect(html).toContain("flex-col items-start");
    expect(html).toContain("No summary provider selected");
    expect(html).toContain('aria-label="Open settings"');
    expect(html).toContain("Open settings");
    expect(html).not.toContain("text-red-600");
  });

  test("offers settings for a missing api key error", () => {
    const html = render({
      meta: claude,
      summary: result({ error: new Error("Claude API key not set") }),
    });

    expect(html).toContain("Claude API key not set");
    expect(html).toContain("bg-rose-50");
    expect(html).toContain("text-rose-800");
    expect(html).toContain('aria-label="Open settings"');
  });

  test("does not offer settings for a generic error", () => {
    const html = render({
      meta: claude,
      summary: result({ error: new Error("Claude API request failed (401)") }),
    });

    expect(html).toContain("Claude API request failed (401)");
    expect(html).toContain("bg-rose-50");
    expect(html).toContain("text-rose-800");
    expect(html).toContain("dark:bg-rose-950");
    expect(html).toContain("dark:text-rose-200");
    expect(html).not.toContain("Open settings");
  });

  test("renders streaming markdown while fetching", () => {
    const html = render({
      meta: claude,
      summary: result({ isFetching: true }),
      streamingText: "**Streaming** in progress",
    });

    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('data-streaming="true"');
    expect(html).toContain("<strong");
    expect(html).toContain("Streaming</strong> in progress");
    expect(html).not.toContain("Generating summary");
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import type { UseQueryResult } from "@tanstack/react-query";

import Summary from "./summary";
import type { SummaryResult } from "@lib/summarizers/meta";
import type { SummaryMeta } from "@lib/summarizers/meta";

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

const render = (
  props: {
    summary?: UseQueryResult<SummaryResult>;
    valid?: boolean;
    auto?: boolean;
    meta?: SummaryMeta;
  } = {},
) =>
  renderToStaticMarkup(
    <Summary
      summary={props.summary ?? result()}
      valid={props.valid ?? true}
      auto={props.auto ?? true}
      meta={props.meta ?? claude}
    />,
  );

describe("Summary meta line", () => {
  test("shows the provider and model before generation starts", () => {
    const html = render({ auto: false });

    expect(html).toContain("Claude AI \u00b7 claude-haiku-4-5-20251001");
    expect(html).toContain("Auto generation disabled");
  });

  test("shows the provider and model while generating", () => {
    const html = render({ summary: result({ isFetching: true }) });

    expect(html).toContain("Claude AI \u00b7 claude-haiku-4-5-20251001");
    expect(html).toContain("Generating summary");
  });

  test("prefers the current settings model over prior summary metadata", () => {
    const html = render({
      meta: claude,
      summary: result({
        isFetched: true,
        data: {
          summary: "A summary.",
          meta: { id: "gemini", name: "Gemini", model: "gemini-3.5-flash-lite" },
        },
      }),
    });

    expect(html).toContain("Claude AI \u00b7 claude-haiku-4-5-20251001");
    expect(html).not.toContain("Gemini");
    expect(html).toContain("A summary.");
  });

  test("falls back to summary metadata when settings meta is absent", () => {
    const html = renderToStaticMarkup(
      <Summary
        summary={result({
          isFetched: true,
          data: {
            summary: "A summary.",
            meta: { id: "gemini", name: "Gemini", model: "gemini-3.5-flash-lite" },
          },
        })}
        valid={true}
        auto={true}
      />,
    );

    expect(html).toContain("Gemini \u00b7 gemini-3.5-flash-lite");
    expect(html).toContain("A summary.");
  });

  test("keeps the meta line when generation fails", () => {
    const html = render({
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
        data: {
          summary: "Old summary.",
          meta: { id: "gemini", name: "Gemini", model: "gemini-3.5-flash-lite" },
        },
      }),
    });

    expect(html).toContain("Claude AI \u00b7 claude-haiku-4-5-20251001");
    expect(html).not.toContain("Gemini");
  });

  test("shows the current settings model when a retry fails after a prior summary", () => {
    const html = render({
      meta: claude,
      summary: result({
        isFetched: true,
        error: new Error("Claude API request failed (401)"),
        data: {
          summary: "Old summary.",
          meta: { id: "gemini", name: "Gemini", model: "gemini-3.5-flash-lite" },
        },
      }),
    });

    expect(html).toContain("Claude AI \u00b7 claude-haiku-4-5-20251001");
    expect(html).not.toContain("Gemini");
  });
});

describe("Summary states", () => {
  test("asks for a provider when none is selected", () => {
    expect(render({ valid: false })).toContain(
      "No summary provider selected, please check the settings.",
    );
  });

  test("renders summary as Markdown", () => {
    const html = render({
      summary: result({
        isFetched: true,
        data: {
          summary: "## Key points\n\n- **First** item\n- Second item\n\none\ntwo",
          meta: claude,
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
    const html = render({ valid: false });

    expect(html).toContain("flex-col items-start");
    expect(html).toContain("No summary provider selected");
    expect(html).toContain('aria-label="Open settings"');
    expect(html).toContain("Open settings");
    expect(html).not.toContain("text-red-600");
  });

  test("offers settings for a missing api key error", () => {
    const html = render({
      summary: result({ error: new Error("Claude API key not set") }),
    });

    expect(html).toContain("Claude API key not set");
    expect(html).toContain("bg-rose-50");
    expect(html).toContain("text-rose-800");
    expect(html).toContain('aria-label="Open settings"');
  });

  test("does not offer settings for a generic error", () => {
    const html = render({
      summary: result({ error: new Error("Claude API request failed (401)") }),
    });

    expect(html).toContain("Claude API request failed (401)");
    expect(html).toContain("bg-rose-50");
    expect(html).toContain("text-rose-800");
    expect(html).not.toContain("Open settings");
  });
});

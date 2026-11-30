import {
  formatSummaryMeta,
  requireModel,
  resolveModel,
  summarizerMeta,
} from "./meta";
import type { Settings } from "@lib/settings";

const settings = (over: Settings): Settings => over;

describe("summarizerMeta", () => {
  test("is undefined without a selected provider", () => {
    expect(summarizerMeta(undefined)).toBeUndefined();
    expect(summarizerMeta(settings({}))).toBeUndefined();
    expect(summarizerMeta(settings({ selectedSummarizer: "unknown" }))).toBeUndefined();
  });

  test("uses the claude default model", () => {
    expect(summarizerMeta(settings({ selectedSummarizer: "claude" }))).toEqual({
      id: "claude",
      name: "Claude AI",
      model: "claude-haiku-4-5-20251001",
    });
  });

  test("uses the gemini default model", () => {
    expect(summarizerMeta(settings({ selectedSummarizer: "gemini" }))).toEqual({
      id: "gemini",
      name: "Gemini",
      model: "gemini-3.5-flash-lite",
    });
  });

  test("prefers the configured model", () => {
    expect(
      summarizerMeta(
        settings({
          selectedSummarizer: "claude",
          summarizers: { claude: { model: "claude-sonnet-4-5" } },
        }),
      ),
    ).toEqual({ id: "claude", name: "Claude AI", model: "claude-sonnet-4-5" });
  });

  test("treats an empty configured model as unset", () => {
    expect(
      summarizerMeta(
        settings({
          selectedSummarizer: "gemini",
          summarizers: { gemini: { model: "  " } },
        }),
      )?.model,
    ).toBe("gemini-3.5-flash-lite");
  });

  test("has no model for an openai compatible backend before setup", () => {
    expect(summarizerMeta(settings({ selectedSummarizer: "openai" }))).toEqual({
      id: "openai",
      name: "OpenAI Compatible",
    });
  });

  test("reads selectedModel from PublicSettings without requiring secrets", () => {
    expect(
      summarizerMeta({
        selectedSummarizer: "openai",
        selectedModel: "gpt-4o-mini",
        general: { autoSummary: true },
      }),
    ).toEqual({
      id: "openai",
      name: "OpenAI Compatible",
      model: "gpt-4o-mini",
    });
  });
});

describe("formatSummaryMeta", () => {
  test("joins provider and model", () => {
    expect(
      formatSummaryMeta({
        id: "claude",
        name: "Claude AI",
        model: "claude-haiku-4-5-20251001",
      }),
    ).toBe("Claude AI \u00b7 claude-haiku-4-5-20251001");
  });

  test("omits a missing model", () => {
    expect(formatSummaryMeta({ id: "openai", name: "OpenAI Compatible" })).toBe(
      "OpenAI Compatible",
    );
  });

  test("is empty without metadata", () => {
    expect(formatSummaryMeta(undefined)).toBe("");
  });
});

describe("resolveModel", () => {
  test("falls back to the provider default", () => {
    expect(resolveModel("claude", undefined)).toBe("claude-haiku-4-5-20251001");
    expect(resolveModel("gemini", {})).toBe("gemini-3.5-flash-lite");
  });

  test("prefers a configured model and trims it", () => {
    expect(resolveModel("claude", { model: " claude-sonnet-4-5 " })).toBe(
      "claude-sonnet-4-5",
    );
  });

  test("treats a blank configured model as unset", () => {
    expect(resolveModel("gemini", { model: "  " })).toBe("gemini-3.5-flash-lite");
  });

  test("has no default for an unconfigured openai backend", () => {
    expect(resolveModel("openai", {})).toBeUndefined();
  });
});

describe("requireModel", () => {
  test("returns the default when nothing is configured", () => {
    expect(requireModel("claude", undefined)).toBe("claude-haiku-4-5-20251001");
  });

  test("throws when a provider has no model", () => {
    expect(() => requireModel("openai" as "claude", {})).toThrow();
  });
});

import { isConfigError, summaryState } from "./summary-state";

const claude = { id: "claude", name: "Claude AI", model: "claude-haiku-4-5-20251001" };

const base = {
  meta: claude,
  auto: true,
  isFetched: false,
  isFetching: false,
};

describe("summaryState", () => {
  test("missing provider wins over everything else", () => {
    expect(
      summaryState({
        ...base,
        meta: undefined,
        isFetched: true,
        data: { summary: "text" },
      }),
    ).toEqual({ type: "no-provider" });
  });

  test("auto generation off before any fetch", () => {
    expect(summaryState({ ...base, auto: false })).toEqual({ type: "auto-off" });
  });

  test("auto generation off does not hide a fetched summary or an in-flight fetch", () => {
    expect(
      summaryState({ ...base, auto: false, isFetched: true, data: { summary: "text" } })
        .type,
    ).toBe("summary");
    expect(summaryState({ ...base, auto: false, isFetching: true }).type).toBe(
      "loading",
    );
  });

  test("classifies a missing api key error as a config error", () => {
    expect(
      summaryState({ ...base, error: new Error("Claude API key not set") }),
    ).toEqual({
      type: "error",
      message: "Claude API key not set",
      configError: true,
    });
  });

  test("keeps generic errors without the config flag", () => {
    expect(
      summaryState({ ...base, error: new Error("request failed (401)") }),
    ).toEqual({
      type: "error",
      message: "request failed (401)",
      configError: false,
    });
  });

  test("prefers the error over stale data", () => {
    expect(
      summaryState({
        ...base,
        isFetched: true,
        error: new Error("boom"),
        data: { summary: "text" },
      }).type,
    ).toBe("error");
  });

  test("returns the summary text", () => {
    expect(
      summaryState({ ...base, isFetched: true, data: { summary: "text" } }),
    ).toEqual({ type: "summary", text: "text" });
  });

  test("falls back to loading", () => {
    expect(summaryState(base)).toEqual({ type: "loading" });
  });

  test("returns streaming state when fetching with streamed text", () => {
    expect(
      summaryState({
        ...base,
        isFetching: true,
        streamingText: "Partial",
      }),
    ).toEqual({ type: "streaming", text: "Partial" });
  });

  test("switches to streaming text while regenerating over prior summary or error", () => {
    expect(
      summaryState({
        ...base,
        isFetched: true,
        isFetching: true,
        data: { summary: "Old summary" },
        streamingText: "New chunk",
      }),
    ).toEqual({ type: "streaming", text: "New chunk" });

    expect(
      summaryState({
        ...base,
        isFetched: true,
        isFetching: true,
        error: new Error("old error"),
        streamingText: "Recovered chunk",
      }),
    ).toEqual({ type: "streaming", text: "Recovered chunk" });
  });

  test("ignores stale streamingText once fetching completes", () => {
    expect(
      summaryState({
        ...base,
        isFetched: true,
        isFetching: false,
        data: { summary: "Final summary" },
        streamingText: "Partial",
      }),
    ).toEqual({ type: "summary", text: "Final summary" });
  });
});

describe("isConfigError", () => {
  test("matches the missing key messages", () => {
    expect(isConfigError("Claude API key not set")).toBe(true);
    expect(isConfigError("Google api key not set.")).toBe(true);
  });

  test("matches misconfigured backends", () => {
    expect(
      isConfigError(
        "OpenAI backend is not properly configured, pls review it in Options.",
      ),
    ).toBe(true);
    expect(isConfigError("no model configured for claude")).toBe(true);
    expect(isConfigError("no available summarizer")).toBe(true);
  });

  test("does not match unrelated errors", () => {
    expect(isConfigError("request failed (401)")).toBe(false);
    expect(isConfigError("")).toBe(false);
  });
});

import {
  DEFAULT_SYSTEM_PROMPT_TEMPLATE,
  parseSummaryWordLimit,
  resolveSummaryWordLimit,
  sanitizeContent,
  SUMMARY_WORD_LIMIT,
  systemPrompt,
} from "./utils";

const words = (count: number): string =>
  Array.from({ length: count }, (_, index) => `w${index}`).join(" ");

describe("sanitize string", () => {
  test("replace multiple spaces to one", () => {
    expect(sanitizeContent("a   b  c\n\nd")).toBe("a b c d");
  });

  test("truncate to first K words split by spaces", () => {
    expect(sanitizeContent("a   b  c\n\nd", 2)).toBe("a b");
    expect(sanitizeContent("a   b  c\n\nd", 4)).toBe("a b c d");
  });

  test("defaults to the shared word budget", () => {
    expect(SUMMARY_WORD_LIMIT).toBe(20000);
    expect(sanitizeContent(words(20001)).split(" ")).toHaveLength(
      SUMMARY_WORD_LIMIT,
    );
  });

  test("keeps a document at exactly the word budget intact", () => {
    expect(sanitizeContent(words(20000))).toBe(words(20000));
  });

  test("normalizes whitespace at the default budget", () => {
    expect(sanitizeContent("a \n\t b   c")).toBe("a b c");
  });

  test("trims leading and trailing whitespace without consuming word slots", () => {
    expect(sanitizeContent("  \n\t a   b  c  ", 2)).toBe("a b");
    expect(sanitizeContent("   \n\t  ")).toBe("");
  });

  test("treats 0 as unlimited", () => {
    expect(sanitizeContent(words(20005), 0).split(" ")).toHaveLength(20005);
  });

  test("falls back to the default word budget for invalid limits", () => {
    expect(resolveSummaryWordLimit(undefined)).toBe(SUMMARY_WORD_LIMIT);
    expect(resolveSummaryWordLimit(-1)).toBe(SUMMARY_WORD_LIMIT);
    expect(resolveSummaryWordLimit(Number.NaN)).toBe(SUMMARY_WORD_LIMIT);
    expect(resolveSummaryWordLimit(Number.POSITIVE_INFINITY)).toBe(
      SUMMARY_WORD_LIMIT,
    );
    expect(resolveSummaryWordLimit(0)).toBe(0);
    expect(resolveSummaryWordLimit(500.9)).toBe(500);

    expect(sanitizeContent(words(20005), -5).split(" ")).toHaveLength(
      SUMMARY_WORD_LIMIT,
    );
    expect(sanitizeContent(words(20005), Number.NaN).split(" ")).toHaveLength(
      SUMMARY_WORD_LIMIT,
    );
  });

  test("parses user-entered word limits safely", () => {
    expect(parseSummaryWordLimit("")).toBe(SUMMARY_WORD_LIMIT);
    expect(parseSummaryWordLimit("   ")).toBe(SUMMARY_WORD_LIMIT);
    expect(parseSummaryWordLimit("0")).toBe(0);
    expect(parseSummaryWordLimit("5000")).toBe(5000);
    expect(parseSummaryWordLimit(" 1234.9 ")).toBe(1234);
    expect(parseSummaryWordLimit("-10")).toBe(SUMMARY_WORD_LIMIT);
    expect(parseSummaryWordLimit("abc")).toBe(SUMMARY_WORD_LIMIT);
  });
});

describe("systemPrompt", () => {
  test("requests clean Markdown in the target language", () => {
    const prompt = systemPrompt("English");

    expect(prompt).toContain("Markdown");
    expect(prompt).toContain("in English");
    expect(prompt).not.toContain("paragraph form");
  });

  test("instructs the model to keep summaries brief and avoids length-expanding directives", () => {
    const prompt = systemPrompt("English");

    expect(prompt).toMatch(/brief|short|concise/i);
    expect(prompt).toMatch(/bullet/i);
    expect(prompt).not.toMatch(/\b(thorough|in-depth|complex|comprehensive)\b/i);
  });

  test("fills every language placeholder in the default template", () => {
    expect(systemPrompt("de")).toBe(
      DEFAULT_SYSTEM_PROMPT_TEMPLATE.replaceAll("{{language}}", "de"),
    );
    expect(systemPrompt("de")).not.toContain("{{language}}");
  });

  test("fills every language placeholder in a custom template", () => {
    expect(
      systemPrompt("French", "Write in {{language}}. Output {{language}} only."),
    ).toBe("Write in French. Output French only.");
  });

  test("keeps a custom template without a placeholder verbatim", () => {
    expect(systemPrompt("de", "Summarize briefly.")).toBe(
      "Summarize briefly.",
    );
  });

  test("falls back to the default template when the custom one is blank", () => {
    expect(systemPrompt("de", "")).toBe(systemPrompt("de"));
    expect(systemPrompt("de", "   \n ")).toBe(systemPrompt("de"));
  });
});

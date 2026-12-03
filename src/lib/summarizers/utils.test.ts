import {
  DEFAULT_SYSTEM_PROMPT_TEMPLATE,
  sanitizeContent,
  systemPrompt,
} from "./utils";

describe("sanitize string", () => {
  test("replace multiple spaces to one", () => {
    expect(sanitizeContent("a   b  c\n\nd")).toBe("a b c d");
  });

  test("truncate to first K words split by spaces", () => {
    expect(sanitizeContent("a   b  c\n\nd", 2)).toBe("a b");
    expect(sanitizeContent("a   b  c\n\nd", 4)).toBe("a b c d");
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

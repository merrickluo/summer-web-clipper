import { sanitizeContent, systemPrompt } from "./utils";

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
});

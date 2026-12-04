import {
  buildObsidianExport,
  DEFAULT_NOTE_TEMPLATE,
  formatLocalDate,
  isObsidianUri,
  normalizeFolder,
  renderTemplate,
  sanitizeFileName,
} from "./obsidian";
import { Doc } from "./readbility";

const baseDoc: Doc = {
  title: "Understanding Web Extensions",
  byline: "Ada Lovelace",
  textContent: "Full article body",
  length: 17,
  excerpt: "An overview",
  siteName: "Example Blog",
  readable: true,
  url: "https://example.com/articles/web-extensions",
  language: "en",
};

const fixedDate = new Date(2026, 11, 4, 9, 30, 0);

describe("formatLocalDate", () => {
  test("formats local year, month, and day with zero padding", () => {
    expect(formatLocalDate(new Date(2026, 0, 5))).toBe("2026-01-05");
    expect(formatLocalDate(fixedDate)).toBe("2026-12-04");
  });
});

describe("sanitizeFileName", () => {
  test("strips characters invalid in Obsidian note filenames", () => {
    expect(sanitizeFileName('A/B\\C:D*E?F"G<H>I|J#K^L[M]N')).toBe(
      "A B C D E F G H I J K L M N",
    );
  });

  test("trims dots, spaces, and trailing .md extension", () => {
    expect(sanitizeFileName("  ...My Note.md  ")).toBe("My Note");
  });

  test("falls back to Untitled note when nothing remains", () => {
    expect(sanitizeFileName("///:::...")).toBe("Untitled note");
  });

  test("caps overly long filenames", () => {
    const longTitle = "a".repeat(200);
    expect(sanitizeFileName(longTitle)).toHaveLength(150);
  });
});

describe("normalizeFolder", () => {
  test("normalizes slashes and drops relative traversal segments", () => {
    expect(normalizeFolder("/Clippings\\Web/./../Articles/")).toBe(
      "Clippings/Web/Articles",
    );
  });

  test("returns empty string for blank input", () => {
    expect(normalizeFolder("")).toBe("");
    expect(normalizeFolder("   /   ")).toBe("");
  });
});

describe("renderTemplate", () => {
  const data = {
    title: "Title with {url}",
    url: "https://example.com",
    summary: "Short summary",
    text: "Full text",
    author: "Jane Doe",
    site: "Example",
    date: "2026-12-04",
  };

  test("supports both double-brace and single-brace placeholders", () => {
    expect(
      renderTemplate(
        "{{title}} | {url} | {{summary}} | {author} | {{site}} | {{date}} | {text}",
        data,
      ),
    ).toBe(
      "Title with {url} | https://example.com | Short summary | Jane Doe | Example | 2026-12-04 | Full text",
    );
  });

  test("does not double-substitute placeholders present inside values", () => {
    expect(renderTemplate("{{title}}", data)).toBe("Title with {url}");
  });

  test("preserves unknown placeholders", () => {
    expect(renderTemplate("{{unknown}} {other}", data)).toBe(
      "{{unknown}} {other}",
    );
  });
});

describe("buildObsidianExport", () => {
  test("defaults to clipboard mode using active vault and default template", () => {
    const plan = buildObsidianExport(
      { doc: baseDoc, summary: "Key takeaways." },
      {},
      fixedDate,
    );

    expect(plan.useClipboard).toBe(true);
    expect(plan.content).toBe(
      [
        "---",
        "source: https://example.com/articles/web-extensions",
        "created: 2026-12-04",
        "---",
        "",
        "Key takeaways.",
      ].join("\n"),
    );
    expect(plan.uri).toBe(
      "obsidian://new?name=Understanding%20Web%20Extensions&clipboard=true",
    );
    expect(plan.uri).not.toContain("content=");
    expect(plan.uri).not.toContain("+");
  });

  test("passes encoded content in the URI when useClipboard is disabled", () => {
    const plan = buildObsidianExport(
      { doc: baseDoc, summary: "Key takeaways." },
      {
        vault: "My Vault",
        folder: "Clippings/Web",
        noteName: "{{date}} - {{title}}",
        template: "# {{title}}\n\n{{summary}}",
        mode: "append",
        silent: true,
        useClipboard: false,
      },
      fixedDate,
    );

    expect(plan.useClipboard).toBe(false);
    expect(plan.content).toBe("# Understanding Web Extensions\n\nKey takeaways.");
    expect(plan.uri).toBe(
      "obsidian://new?vault=My%20Vault&file=Clippings%2FWeb%2F2026-12-04%20-%20Understanding%20Web%20Extensions&append=true&silent=true&content=%23%20Understanding%20Web%20Extensions%0A%0AKey%20takeaways.",
    );
    expect(plan.uri).not.toContain("clipboard=true");
  });

  test("supports overwrite mode", () => {
    const plan = buildObsidianExport(
      { doc: baseDoc, summary: "Summary" },
      { mode: "overwrite", useClipboard: true },
      fixedDate,
    );

    expect(plan.uri).toContain("overwrite=true");
    expect(plan.uri).not.toContain("append=true");
  });

  test("falls back to default template when template is whitespace", () => {
    const plan = buildObsidianExport(
      { doc: baseDoc, summary: "Summary" },
      { template: "   " },
      fixedDate,
    );

    expect(plan.content).toBe(
      renderTemplate(DEFAULT_NOTE_TEMPLATE, {
        title: baseDoc.title,
        url: baseDoc.url,
        summary: "Summary",
        text: baseDoc.textContent,
        author: baseDoc.byline,
        site: baseDoc.siteName,
        date: "2026-12-04",
      }),
    );
  });
});

describe("isObsidianUri", () => {
  test("accepts obsidian:// URIs and rejects other schemes", () => {
    expect(isObsidianUri("obsidian://new?name=Test&clipboard=true")).toBe(true);
    expect(isObsidianUri("https://obsidian.md")).toBe(false);
    expect(isObsidianUri("javascript:alert(1)")).toBe(false);
    expect(isObsidianUri(undefined)).toBe(false);
  });
});

import { renderToStaticMarkup } from "react-dom/server";

import Markdown from "./markdown";

const render = (text: string) => renderToStaticMarkup(<Markdown text={text} />);

describe("Markdown", () => {
  test("renders paragraphs and soft line breaks", () => {
    const html = render("First line\nSecond line\n\nSecond paragraph");

    expect(html).toContain("<p");
    expect(html).toContain("First line<br/>Second line");
    expect(html).toContain("Second paragraph");
  });

  test("renders headings", () => {
    const html = render("# Title\n\n## Section\n\n### Sub");

    expect(html).toContain("<h1");
    expect(html).toContain("Title</h1>");
    expect(html).toContain("<h2");
    expect(html).toContain("Section</h2>");
    expect(html).toContain("<h3");
    expect(html).toContain("Sub</h3>");
  });

  test("renders inline formatting", () => {
    const html = render("**bold** *italic* ~~strike~~ `code`");

    expect(html).toContain("<strong");
    expect(html).toContain("bold</strong>");
    expect(html).toContain("<em>italic</em>");
    expect(html).toContain("<del>strike</del>");
    expect(html).toContain("<code");
    expect(html).toContain("code</code>");
  });

  test("renders unordered, ordered, and nested lists", () => {
    const html = render("- one\n  - nested\n- two\n\n1. first\n2. second");

    expect(html).toContain("<ul");
    expect(html).toContain("swc:list-disc");
    expect(html).toContain("nested");
    expect(html).toContain("<ol");
    expect(html).toContain("swc:list-decimal");
    expect(html).toContain("first");
    expect(html).toContain("second");
  });

  test("renders task list checkboxes as disabled inputs", () => {
    const html = render("- [x] done\n- [ ] todo");

    expect(html).toContain('type="checkbox"');
    expect(html).toContain("checked");
    expect(html).toContain("disabled");
    expect(html).toContain("done");
    expect(html).toContain("todo");
  });

  test("renders fenced code blocks and blockquotes", () => {
    const html = render("> Quoted text\n\n```ts\nconst x = 1 < 2;\n```");

    expect(html).toContain("<blockquote");
    expect(html).toContain("Quoted text");
    expect(html).toContain("<pre");
    expect(html).toContain("const x = 1 &lt; 2;");
  });

  test("renders horizontal rules and GFM tables", () => {
    const html = render(
      "---\n\n| Key | Value |\n| --- | --- |\n| A | **1** |",
    );

    expect(html).toContain("<hr");
    expect(html).toContain("<table");
    expect(html).toContain("<th");
    expect(html).toContain("Key");
    expect(html).toContain("<td");
    expect(html).toContain("<strong");
    expect(html).toContain("1</strong>");
  });

  test("renders safe links with noopener noreferrer and blocks unsafe URLs", () => {
    const safe = render("[Docs](https://example.com)");
    expect(safe).toContain('href="https://example.com/"');
    expect(safe).toContain('target="_blank"');
    expect(safe).toContain('rel="noopener noreferrer"');

    const unsafe = render("[Click](javascript:alert(1))");
    expect(unsafe).not.toContain("<a");
    expect(unsafe).not.toContain("javascript:");
    expect(unsafe).toContain("Click");
  });

  test("does not execute raw HTML", () => {
    const html = render('<script>alert("xss")</script><b>raw</b>');

    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<b>raw</b>");
    expect(html).toContain("&lt;script&gt;");
  });

  test("decodes HTML entities in text without double-escaping", () => {
    const html = render("A & B's \"quote\"");

    expect(html).toContain("A &amp; B&#x27;s &quot;quote&quot;");
    expect(html).not.toContain("&amp;amp;");
  });
});

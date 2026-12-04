import fs from "fs";
import path from "path";

describe("content stylesheet", () => {
  const readCss = () =>
    fs.readFileSync(
      path.join(process.cwd(), "src/pages/content/style.css"),
      "utf8",
    );

  test("does not include the daisyui plugin", () => {
    expect(readCss()).not.toContain('@plugin "daisyui"');
  });

  test("resets inherited styles on :host for Shadow DOM isolation", () => {
    const css = readCss();
    expect(css).toMatch(/:host\s*\{[^}]*all:\s*initial/);
  });

  test("imports tailwindcss directly without nesting under #swc-root or prefix(swc)", () => {
    const css = readCss();
    expect(css).not.toContain("#swc-root");
    expect(css).not.toContain("prefix(swc)");
    expect(css).toContain('@import "tailwindcss"');
  });

  test("initializes Tailwind @property defaults for Shadow DOM compatibility", () => {
    const css = readCss();
    expect(css).toContain("--tw-border-style: solid");
    expect(css).toContain("--tw-shadow: 0 0 #0000");
  });

  test("drives color-scheme from prefers-color-scheme on :host", () => {
    const css = readCss();
    expect(css).toMatch(/:host\s*\{[^}]*color-scheme:\s*light/);
    expect(css).toMatch(
      /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{[\s\S]*?:host\s*\{[^}]*color-scheme:\s*dark/,
    );
  });
});

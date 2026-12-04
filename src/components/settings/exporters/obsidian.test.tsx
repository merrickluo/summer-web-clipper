import { renderToStaticMarkup } from "react-dom/server";

import ObsidianSettings from "./obsidian";

const render = (settings = {}) =>
  renderToStaticMarkup(
    <ObsidianSettings settings={settings} dispatch={jest.fn()} />,
  );

describe("ObsidianSettings", () => {
  test("enables clipboard mode by default and disables silent mode", () => {
    const html = render();

    expect(html).toContain('id="obsidian-vault"');
    expect(html).toContain('id="obsidian-folder"');
    expect(html).toContain('id="obsidian-note-name"');
    expect(html).toContain('id="obsidian-mode"');
    expect(html).toContain('id="obsidian-use-clipboard"');
    expect(html).toMatch(/id="obsidian-use-clipboard"[^>]*checked=""/);
    expect(html).toContain('id="obsidian-silent"');
    expect(html).not.toMatch(/id="obsidian-silent"[^>]*checked=""/);
  });

  test("reflects stored Obsidian settings", () => {
    const html = render({
      exporters: {
        obsidian: {
          vault: "Knowledge",
          folder: "Inbox/Clips",
          noteName: "{{date}} - {{title}}",
          mode: "append",
          useClipboard: false,
          silent: true,
        },
      },
    });

    expect(html).toContain('value="Knowledge"');
    expect(html).toContain('value="Inbox/Clips"');
    expect(html).not.toMatch(/id="obsidian-use-clipboard"[^>]*checked=""/);
    expect(html).toMatch(/id="obsidian-silent"[^>]*checked=""/);
    expect(html).toContain('<option value="append" selected="">');
  });

  test("documents supported template variables", () => {
    const html = render();

    for (const token of [
      "{{url}}",
      "{{title}}",
      "{{summary}}",
      "{{text}}",
      "{{author}}",
      "{{site}}",
      "{{date}}",
    ]) {
      expect(html).toContain(token);
    }
  });
});

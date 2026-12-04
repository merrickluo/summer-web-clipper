import { renderToStaticMarkup } from "react-dom/server";

import JoplinSettings from "./joplin";

const render = (settings = {}) =>
  renderToStaticMarkup(<JoplinSettings settings={settings} dispatch={jest.fn()} />);

describe("JoplinSettings", () => {
  test("asks for a connection before a token is stored", () => {
    const html = render();

    expect(html).toContain('id="joplin-connect"');
    expect(html).toContain("Connect");
    expect(html).toContain("Not connected");
  });

  test("shows the connected state with a stored token", () => {
    const html = render({
      exporters: {
        joplin: { token: "token", notebookId: "nb1", port: 41184 },
      },
    });

    expect(html).toContain("Connected");
    expect(html).not.toContain("Not connected");
    expect(html).toContain('id="joplin-notebook"');
  });

  test("keeps the port optional", () => {
    expect(render()).toContain("Auto");
  });

  test("documents the note template variables", () => {
    const html = render();

    for (const variable of ["{url}", "{title}", "{text}", "{summary}"]) {
      expect(html).toContain(variable);
    }
  });
});

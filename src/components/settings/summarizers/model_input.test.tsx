import { renderToStaticMarkup } from "react-dom/server";

import { mergeModelOptions, ModelInput } from "./model_input";

describe("mergeModelOptions", () => {
  test("puts cached live models first and appends unseen built-in models", () => {
    expect(
      mergeModelOptions(
        ["claude-sonnet-5-5", "claude-new-6"],
        ["claude-haiku-5-5", "claude-sonnet-5-5"],
      ),
    ).toEqual(["claude-sonnet-5-5", "claude-new-6", "claude-haiku-5-5"]);
  });

  test("falls back to built-in models when cache is empty", () => {
    expect(mergeModelOptions(undefined, ["gemini-3.5-flash-lite"])).toEqual([
      "gemini-3.5-flash-lite",
    ]);
  });
});

describe("ModelInput", () => {
  test("renders an editable input with datalist options and a Refresh button", () => {
    const html = renderToStaticMarkup(
      <ModelInput
        provider="claude"
        listId="claude-models"
        defaultValue="claude-haiku-5-5"
        builtinModels={["claude-haiku-5-5", "claude-sonnet-5-5"]}
        apikey=""
        onChange={jest.fn()}
      />,
    );

    expect(html).toContain('list="claude-models"');
    expect(html).toContain('value="claude-haiku-5-5"');
    expect(html).toContain('<option value="claude-haiku-5-5">');
    expect(html).toContain('<option value="claude-sonnet-5-5">');
    expect(html).toContain("Refresh");
  });
});

import { renderToStaticMarkup } from "react-dom/server";

import OpenAISettings from "./openai";

describe("OpenAISettings", () => {
  test("renders the provider presets as base URL candidates", () => {
    const html = renderToStaticMarkup(
      <OpenAISettings settings={{}} dispatch={jest.fn()} />,
    );

    expect(html).toContain('<option value="https://api.openai.com"></option>');
    expect(
      html).toContain('<option value="https://opencode.ai/inference/go"></option>');
  });
});

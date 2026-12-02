import { renderToStaticMarkup } from "react-dom/server";

import ClaudeSettings from "./claude";
import GeminiSettings from "./gemini";
import OpenAISettings from "./openai";

describe("ClaudeSettings", () => {
  test("renders an editable model input with updated Claude models and Refresh button", () => {
    const html = renderToStaticMarkup(
      <ClaudeSettings settings={{}} dispatch={jest.fn()} />,
    );

    expect(html).toContain('value="claude-haiku-5-5"');
    expect(html).toContain('<option value="claude-sonnet-5-5">');
    expect(html).toContain('<option value="claude-opus-5-5">');
    expect(html).toContain('<option value="claude-fable-5-2">');
    expect(html).not.toContain("<select");
    expect(html).toContain("Refresh");
  });
});

describe("GeminiSettings", () => {
  test("renders updated Gemini models and Refresh button", () => {
    const html = renderToStaticMarkup(
      <GeminiSettings settings={{}} dispatch={jest.fn()} />,
    );

    expect(html).toContain('value="gemini-3.5-flash-lite"');
    expect(html).toContain('<option value="gemini-3.8-flash">');
    expect(html).toContain('<option value="gemini-4-hydrogen">');
    expect(html).toContain('<option value="gemini-4-argon">');
    expect(html).toContain("Refresh");
  });
});

describe("OpenAISettings", () => {
  test("renders updated models for selected provider preset and Refresh button", () => {
    const html = renderToStaticMarkup(
      <OpenAISettings
        settings={{
          summarizers: { openai: { baseurl: "https://api.openai.com" } },
        }}
        dispatch={jest.fn()}
      />,
    );

    expect(html).toContain('<option value="gpt-6-luna">');
    expect(html).toContain('<option value="gpt-6.2-sol">');
    expect(html).toContain('<option value="gpt-6.2-astra">');
    expect(html).toContain("Refresh");
  });
});

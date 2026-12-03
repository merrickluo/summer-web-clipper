import { renderToStaticMarkup } from "react-dom/server";

import { DEFAULT_GEMINI_BASEURL } from "@lib/models/catalog";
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

    expect(html).toContain('value="gemini-4-hydrogen"');
    expect(html).toContain('<option value="gemini-3.8-flash">');
    expect(html).toContain('<option value="gemini-4-hydrogen">');
    expect(html).toContain('<option value="gemini-4-argon">');
    expect(html).toContain("Refresh");
  });

  test("defaults the base URL input to the official endpoint", () => {
    const html = renderToStaticMarkup(
      <GeminiSettings settings={{}} dispatch={jest.fn()} />,
    );

    expect(html).toContain(`value="${DEFAULT_GEMINI_BASEURL}"`);
    expect(html).toContain(`placeholder="${DEFAULT_GEMINI_BASEURL}"`);
  });

  test("keeps a stored base URL override in the input", () => {
    const html = renderToStaticMarkup(
      <GeminiSettings
        settings={{
          summarizers: {
            gemini: { baseurl: "https://gemini-proxy.test" },
          },
        }}
        dispatch={jest.fn()}
      />,
    );

    expect(html).toContain('value="https://gemini-proxy.test"');
  });

  test("uses uniform daisyUI input styling for the API key", () => {
    const html = renderToStaticMarkup(
      <GeminiSettings settings={{}} dispatch={jest.fn()} />,
    );

    expect(html).toContain('id="gemini-apikey"');
    expect(html).toContain('class="input w-full"');
    expect(html).not.toContain("bg-gray-50");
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

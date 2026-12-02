import { renderToStaticMarkup } from "react-dom/server";

import OpenAISettings from "./openai";

describe("OpenAISettings", () => {
  test("places the API key help text outside the floating-label wrapper", () => {
    const html = renderToStaticMarkup(
      <OpenAISettings settings={{}} dispatch={jest.fn()} />,
    );

    expect(html).toMatch(
      /<label class="floating-label mt-4"><span>API Key<\/span><input[^>]*id="apikey"[^>]*\/><\/label>/,
    );
    expect(html).toContain(
      '<p class="text-sm text-gray-500 mt-2"><span>Find your API Key',
    );
  });

  test("renders the Service Tier label above the button group", () => {
    const html = renderToStaticMarkup(
      <OpenAISettings settings={{}} dispatch={jest.fn()} />,
    );

    expect(html).toMatch(/<div class="mt-4 flex flex-col gap-1">/);
  });
});

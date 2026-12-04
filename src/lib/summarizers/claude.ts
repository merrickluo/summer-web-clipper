import { Doc } from "@lib/readbility";
import { DEFAULT_CLAUDE_MODEL } from "@lib/models/catalog";
import { fetchWithTimeout } from "../http";
import { configuredModel } from "./meta";
import type { Summarizer, SummarizerOptions } from "./types";
import { sanitizeContent, systemPrompt } from "./utils";

interface ClaudeMessageResponse {
  content: Array<{ type: string; text?: string }>;
}

const summarize = async (doc: Doc, options: SummarizerOptions): Promise<string> => {
  if (!options.apikey) {
    throw new Error("Claude API key not set");
  }

  const model = configuredModel(options.model) ?? DEFAULT_CLAUDE_MODEL;
  const language = options.language || doc.language;
  const docXml = `<document>${doc.title}\n${sanitizeContent(
    doc.textContent,
    options.wordLimit,
  )}</document>`;
  const response = await fetchWithTimeout(
    "https://api.anthropic.com/v1/messages",
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": options.apikey,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({
        model,
        max_tokens: 1536,
        system: systemPrompt(language, options.systemPrompt),
        messages: [{ role: "user", content: docXml }],
      }),
    },
    "Claude",
    options.timeoutMs,
  );

  if (!response.ok) {
    throw new Error(
      `Claude API request failed (${response.status}): ${await response.text()}`,
    );
  }

  const message = (await response.json()) as ClaudeMessageResponse;
  let summary = "";
  for (const block of message.content) {
    if (block.type === "text") {
      summary = block.text ?? "";
    }
  }
  return summary;
};

export default { id: "claude", summarize } satisfies Summarizer;

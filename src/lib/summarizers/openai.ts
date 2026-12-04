import { Doc } from "@lib/readbility";
import { getCompletion } from "../api/openai";
import type { Summarizer, SummarizerOptions } from "./types";
import { sanitizeContent, systemPrompt } from "./utils";

const summarize = async (doc: Doc, options: SummarizerOptions): Promise<string> => {
  if (!options.baseurl || !options.apikey || !options.model) {
    throw new Error(
      "OpenAI backend is not properly configured, pls review it in Options."
    );
  }

  const language = options.language || doc.language;

  return await getCompletion(
    options.baseurl,
    options.apikey,
    options.model,
    [
      {
        role: "system",
        content: systemPrompt(language, options.systemPrompt),
      },
      {
        role: "user",
        content: sanitizeContent(
          `${doc.title}\n${doc.textContent}`,
          options.wordLimit,
        ),
      },
    ],
    options.timeoutMs,
    {
      stream: Boolean(options.stream),
      onChunk: options.onChunk,
      signal: options.signal,
    },
  );
};

export default { id: "openai", summarize } satisfies Summarizer;

import { Doc } from "@lib/readbility";
import { REQUEST_TIMEOUT_MS } from "../http";
import { getCompletion } from "../api/openai";
import { sanitizeContent, systemPrompt } from "./utils";

const summarize = async (doc: Doc, options: any): Promise<string> => {
  if (!options?.baseurl || !options?.apikey || !options?.model) {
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
        content: sanitizeContent(`${doc.title}\n${doc.textContent}`),
      },
    ],
    options.timeoutMs ?? REQUEST_TIMEOUT_MS,
  );
};

export default {
  id: "openai",
  summarize,
};

import { GoogleGenerativeAI } from "@google/generative-ai";
import { DEFAULT_GEMINI_BASEURL, DEFAULT_GEMINI_MODEL } from "@lib/models/catalog";
import { Doc } from "@lib/readbility";
import { configuredModel } from "./meta";
import type { Summarizer, SummarizerOptions } from "./types";
import { sanitizeContent, SUMMARY_WORD_LIMIT, systemPrompt } from "./utils";

const getCompletion = async (
  baseurl: string,
  apikey: string,
  model: string,
  prompt: string,
  content: string,
  timeoutMs: number
): Promise<string> => {
  const genAI = new GoogleGenerativeAI(apikey);
  const generativeModel = genAI.getGenerativeModel(
    { model },
    { baseUrl: baseurl },
  );

  const result = await generativeModel.generateContent(
    {
      contents: [
        {
          role: "user",
          parts: [
            {
              text: content,
            },
          ],
        },
      ],
      systemInstruction: prompt,
    },
    { baseUrl: baseurl, timeout: timeoutMs },
  );
  return result.response.text();
};

const summarize = async (doc: Doc, options: SummarizerOptions): Promise<string> => {
  if (!options.apikey) {
    throw new Error("Google api key not set.");
  }

  const model = configuredModel(options.model) ?? DEFAULT_GEMINI_MODEL;
  const baseurl = options.baseurl || DEFAULT_GEMINI_BASEURL;
  const language = options.language || doc.language;
  const sanitized = sanitizeContent(
    `${doc.title}\n${doc.textContent}`,
    SUMMARY_WORD_LIMIT,
  );
  const prompt = systemPrompt(language, options.systemPrompt);
  return await getCompletion(
    baseurl,
    options.apikey,
    model,
    prompt,
    sanitized,
    options.timeoutMs,
  );
};

export default { id: "gemini", summarize } satisfies Summarizer;

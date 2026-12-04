import { GoogleGenerativeAI } from "@google/generative-ai";
import { DEFAULT_GEMINI_BASEURL } from "@lib/models/catalog";
import { Doc } from "@lib/readbility";
import { requireModel, type SummarizerOptions } from "./meta";
import { sanitizeContent, systemPrompt } from "./utils";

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

  const model = requireModel("gemini", options.model);
  const baseurl = options.baseurl || DEFAULT_GEMINI_BASEURL;
  const language = options.language || doc.language;
  const sanitized = sanitizeContent(`${doc.title}\n${doc.textContent}`, 20000);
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

export default {
  id: "gemini",
  summarize,
};

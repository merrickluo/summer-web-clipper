import { GoogleGenerativeAI } from "@google/generative-ai";
import { DEFAULT_GEMINI_BASEURL } from "@lib/models/catalog";
import { Doc } from "@lib/readbility";
import { requireModel } from "./meta";
import { REQUEST_TIMEOUT_MS } from "../http";
import { sanitizeContent, systemPrompt } from "./utils";

const getCompletion = async (
  baseurl: string,
  apikey: string,
  model: string,
  language: string,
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
      systemInstruction: systemPrompt(language),
    },
    { baseUrl: baseurl, timeout: timeoutMs },
  );
  return result.response.text();
};

const summarize = async (doc: Doc, options: any): Promise<string> => {
  if (!options?.apikey) {
    throw new Error("Google api key not set.");
  }

  const model = requireModel("gemini", options);
  const baseurl = options.baseurl || DEFAULT_GEMINI_BASEURL;
  const language = options.language || doc.language;
  const sanitized = sanitizeContent(`${doc.title}\n${doc.textContent}`, 20000);
  return await getCompletion(
    baseurl,
    options.apikey,
    model,
    language,
    sanitized,
    options.timeoutMs ?? REQUEST_TIMEOUT_MS,
  );
};

export default {
  id: "gemini",
  summarize,
};

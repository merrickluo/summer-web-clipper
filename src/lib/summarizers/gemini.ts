import { GoogleGenerativeAI } from "@google/generative-ai";
import { Doc } from "@lib/readbility";
import { requireModel } from "./meta";
import { REQUEST_TIMEOUT_MS } from "../http";
import { sanitizeContent, systemPrompt } from "./utils";

const getCompletion = async (
  apikey: string,
  model: string,
  language: string,
  content: string
): Promise<string> => {
  const genAI = new GoogleGenerativeAI(apikey);
  const generativeModel = genAI.getGenerativeModel({ model });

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
    { timeout: REQUEST_TIMEOUT_MS },
  );
  return result.response.text();
};

const summarize = async (doc: Doc, options: any): Promise<string> => {
  if (!options?.apikey) {
    throw new Error("Google api key not set.");
  }

  const model = requireModel("gemini", options);
  const sanitized = sanitizeContent(`${doc.title}\n${doc.textContent}`, 20000);
  return await getCompletion(options.apikey, model, doc.language, sanitized);
};

export default {
  id: "gemini",
  summarize,
};

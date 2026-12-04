import { GoogleGenerativeAI } from "@google/generative-ai";
import { createInactivityTimeout } from "@lib/http";
import { DEFAULT_GEMINI_BASEURL, DEFAULT_GEMINI_MODEL } from "@lib/models/catalog";
import { Doc } from "@lib/readbility";
import { configuredModel } from "./meta";
import type { Summarizer, SummarizerOptions } from "./types";
import { sanitizeContent, systemPrompt } from "./utils";

interface GeminiCompletionOptions {
  stream?: boolean;
  onChunk?: (delta: string) => void;
  signal?: AbortSignal;
}

const nextWithAbort = async <T>(
  iterator: AsyncIterator<T>,
  signal: AbortSignal,
): Promise<IteratorResult<T>> => {
  if (signal.aborted) {
    throw signal.reason ?? new DOMException("Aborted", "AbortError");
  }

  return await new Promise((resolve, reject) => {
    const onAbort = () => {
      void iterator.return?.().catch(() => {});
      reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
    };

    signal.addEventListener("abort", onAbort, { once: true });
    iterator.next().then(
      (result) => {
        signal.removeEventListener("abort", onAbort);
        resolve(result);
      },
      (error) => {
        signal.removeEventListener("abort", onAbort);
        reject(error);
      },
    );
  });
};

const getCompletion = async (
  baseurl: string,
  apikey: string,
  model: string,
  prompt: string,
  content: string,
  timeoutMs: number,
  options: GeminiCompletionOptions = {},
): Promise<string> => {
  const genAI = new GoogleGenerativeAI(apikey);
  const generativeModel = genAI.getGenerativeModel(
    { model },
    { baseUrl: baseurl },
  );

  const request = {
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
  };

  if (!options.stream) {
    const result = await generativeModel.generateContent(request, {
      baseUrl: baseurl,
      timeout: timeoutMs,
      ...(options.signal ? { signal: options.signal } : {}),
    });
    return result.response.text();
  }

  const inactivity = createInactivityTimeout("Gemini", timeoutMs, options.signal);
  let iterator: AsyncIterator<{ text: () => string }> | undefined;

  try {
    const result = await generativeModel.generateContentStream(request, {
      baseUrl: baseurl,
      signal: inactivity.signal,
    });
    // SDK tees the stream to populate `response` in parallel; avoid unhandled rejections on abort/error.
    void result.response?.catch(() => {});
    inactivity.touch();

    iterator = result.stream[Symbol.asyncIterator]();
    let accumulated = "";

    while (true) {
      const step = await nextWithAbort(iterator, inactivity.signal);
      if (step.done) {
        break;
      }

      inactivity.touch();
      const delta = step.value.text();
      if (delta.length > 0) {
        accumulated += delta;
        options.onChunk?.(delta);
      }
    }

    if (accumulated.length === 0) {
      throw new Error("Gemini stream ended without message content");
    }

    return accumulated;
  } catch (error) {
    void iterator?.return?.().catch(() => {});
    if (inactivity.isTimedOut()) {
      throw inactivity.timeoutError;
    }
    throw error;
  } finally {
    inactivity.clear();
  }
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
    options.wordLimit,
  );
  const prompt = systemPrompt(language, options.systemPrompt);
  return await getCompletion(
    baseurl,
    options.apikey,
    model,
    prompt,
    sanitized,
    options.timeoutMs,
    {
      stream: Boolean(options.stream),
      onChunk: options.onChunk,
      signal: options.signal,
    },
  );
};

export default { id: "gemini", summarize } satisfies Summarizer;

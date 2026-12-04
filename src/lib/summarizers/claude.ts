import { Doc } from "@lib/readbility";
import { DEFAULT_CLAUDE_MODEL } from "@lib/models/catalog";
import {
  createInactivityTimeout,
  fetchWithTimeout,
  readSseData,
} from "../http";
import { configuredModel } from "./meta";
import type { Summarizer, SummarizerOptions } from "./types";
import { sanitizeContent, systemPrompt } from "./utils";

interface ClaudeMessageResponse {
  content: Array<{ type: string; text?: string }>;
}

interface ClaudeStreamEvent {
  type?: string;
  delta?: { type?: string; text?: unknown };
  error?: { message?: unknown } | string;
}

const extractTextFromMessage = (message: ClaudeMessageResponse): string => {
  let summary = "";
  for (const block of message.content) {
    if (block.type === "text") {
      summary = block.text ?? "";
    }
  }
  return summary;
};

const extractStreamError = (error: ClaudeStreamEvent["error"]): string => {
  if (typeof error === "string") {
    return error;
  }
  if (error && typeof error.message === "string") {
    return error.message;
  }
  return JSON.stringify(error).slice(0, 300);
};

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
  const stream = Boolean(options.stream);
  const url = "https://api.anthropic.com/v1/messages";
  const headers: Record<string, string> = {
    "content-type": "application/json",
    "x-api-key": options.apikey,
    "anthropic-version": "2023-06-01",
    "anthropic-dangerous-direct-browser-access": "true",
    ...(stream ? { accept: "text/event-stream" } : {}),
  };
  const body = JSON.stringify({
    model,
    max_tokens: 1536,
    system: systemPrompt(language, options.systemPrompt),
    messages: [{ role: "user", content: docXml }],
    ...(stream ? { stream: true } : {}),
  });

  if (!stream) {
    const response = await fetchWithTimeout(
      url,
      {
        method: "POST",
        headers,
        body,
      },
      "Claude",
      options.timeoutMs,
      options.signal,
    );

    if (!response.ok) {
      throw new Error(
        `Claude API request failed (${response.status}): ${await response.text()}`,
      );
    }

    const message = (await response.json()) as ClaudeMessageResponse;
    return extractTextFromMessage(message);
  }

  const inactivity = createInactivityTimeout(
    "Claude",
    options.timeoutMs,
    options.signal,
  );

  try {
    const response = await fetch(url, {
      method: "POST",
      headers,
      body,
      signal: inactivity.signal,
    });

    inactivity.touch();

    if (!response.ok) {
      throw new Error(
        `Claude API request failed (${response.status}): ${await response.text()}`,
      );
    }

    const contentType = (response.headers.get("content-type") ?? "").toLowerCase();
    if (contentType.includes("application/json")) {
      const message = (await response.json()) as ClaudeMessageResponse;
      const summary = extractTextFromMessage(message);
      if (summary.length > 0) {
        options.onChunk?.(summary);
      }
      return summary;
    }

    let accumulated = "";

    await readSseData(response, "Claude", inactivity, (data) => {
      let event: ClaudeStreamEvent;
      try {
        event = JSON.parse(data) as ClaudeStreamEvent;
      } catch {
        throw new Error(
          `Claude stream chunk is not valid JSON: ${data.slice(0, 300)}`,
        );
      }

      if (event.type === "error" || event.error !== undefined) {
        throw new Error(
          `Claude stream error: ${extractStreamError(event.error)}`,
        );
      }

      if (event.type === "message_stop") {
        return true;
      }

      if (
        event.type === "content_block_delta" &&
        event.delta?.type === "text_delta" &&
        typeof event.delta.text === "string" &&
        event.delta.text.length > 0
      ) {
        accumulated += event.delta.text;
        options.onChunk?.(event.delta.text);
      }
    });

    if (accumulated.length === 0) {
      throw new Error("Claude stream ended without message content");
    }

    return accumulated;
  } catch (error) {
    if (inactivity.isTimedOut()) {
      throw inactivity.timeoutError;
    }
    throw error;
  } finally {
    inactivity.clear();
  }
};

export default { id: "claude", summarize } satisfies Summarizer;

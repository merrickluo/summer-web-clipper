import {
  assertResponseOk,
  createInactivityTimeout,
  fetchWithTimeout,
  readJsonResponse,
  readSseData,
  type InactivityTimeout,
} from "../http";

const LABEL = "OpenAI-compatible";

// OpenCode Go wants a stable session id per conversation,
// derive it from the request body: text and model-id.
const hash = async (body: string): Promise<string> => {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(body),
  );
  const hex = Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, "0"),
  );

  return hex.join("").slice(0, 32);
};

const buildHeaders = async (
  url: string,
  apikey: string,
  body: string,
  stream: boolean,
): Promise<Record<string, string>> => {
  const headers: Record<string, string> = {
    "content-type": "application/json",
    authorization: `Bearer ${apikey}`,
  };

  if (stream) {
    headers.accept = "text/event-stream";
  }

  if (url.includes("opencode.ai")) {
    headers["x-opencode-session"] = `summer-${await hash(body)}`;
  }

  return headers;
};

interface ChatMessage {
  role: string;
  content: string;
}

interface ChatCompletion {
  choices?: Array<{ message?: { content?: unknown } }>;
}

interface ChatCompletionChunk {
  error?: unknown;
  choices?: Array<{
    delta?: { content?: unknown };
  }>;
}

export interface CompletionOptions {
  stream?: boolean;
  onChunk?: (delta: string) => void;
  signal?: AbortSignal;
}

const extractMessageContent = (data: ChatCompletion): string => {
  const content = data?.choices?.[0]?.message?.content;

  if (typeof content !== "string") {
    throw new Error(
      `${LABEL} response is missing message content: ${JSON.stringify(
        data,
      ).slice(0, 300)}`,
    );
  }

  return content;
};

const extractStreamError = (error: unknown): string => {
  if (typeof error === "string") {
    return error;
  }

  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof (error as { message?: unknown }).message === "string"
  ) {
    return (error as { message: string }).message;
  }

  return JSON.stringify(error).slice(0, 300);
};

const readEventStream = async (
  response: Response,
  inactivity: InactivityTimeout,
  onChunk?: (delta: string) => void,
): Promise<string> => {
  let accumulated = "";

  await readSseData(response, LABEL, inactivity, (data) => {
    if (data === "[DONE]") {
      return true;
    }

    let chunk: ChatCompletionChunk;
    try {
      chunk = JSON.parse(data) as ChatCompletionChunk;
    } catch {
      throw new Error(
        `${LABEL} stream chunk is not valid JSON: ${data.slice(0, 300)}`,
      );
    }

    if (chunk?.error !== undefined && chunk.error !== null) {
      throw new Error(
        `${LABEL} stream error: ${extractStreamError(chunk.error)}`,
      );
    }

    const delta = chunk?.choices?.[0]?.delta?.content;
    if (typeof delta === "string" && delta.length > 0) {
      accumulated += delta;
      onChunk?.(delta);
    }
  });

  if (accumulated.length === 0) {
    throw new Error(`${LABEL} stream ended without message content`);
  }

  return accumulated;
};

const getStreamingCompletion = async (
  url: string,
  apikey: string,
  payload: Record<string, unknown>,
  timeoutMs: number,
  options: CompletionOptions,
): Promise<string> => {
  const body = JSON.stringify(payload);
  const headers = await buildHeaders(url, apikey, body, true);
  const inactivity = createInactivityTimeout(LABEL, timeoutMs, options.signal);

  try {
    const response = await fetch(url, {
      method: "post",
      headers,
      body,
      signal: inactivity.signal,
    });

    inactivity.touch();
    await assertResponseOk(response, LABEL);

    const contentType = (response.headers.get("content-type") ?? "").toLowerCase();
    if (contentType.includes("application/json")) {
      const data = (await response.json()) as ChatCompletion;
      const content = extractMessageContent(data);
      if (content.length > 0) {
        options.onChunk?.(content);
      }
      return content;
    }

    return await readEventStream(response, inactivity, options.onChunk);
  } catch (error) {
    if (inactivity.isTimedOut()) {
      throw inactivity.timeoutError;
    }
    throw error;
  } finally {
    inactivity.clear();
  }
};

export const getCompletion = async (
  baseurl: string,
  apikey: string,
  model: string,
  messages: ChatMessage[],
  timeoutMs: number,
  options: CompletionOptions = {},
): Promise<string> => {
  const stream = Boolean(options.stream);
  const payload: Record<string, unknown> = stream
    ? { model, messages, stream: true }
    : { model, messages };
  const url = baseurl + "/v1/chat/completions";

  if (stream) {
    return await getStreamingCompletion(url, apikey, payload, timeoutMs, options);
  }

  const body = JSON.stringify(payload);
  const headers = await buildHeaders(url, apikey, body, false);
  const response = await fetchWithTimeout(
    url,
    {
      method: "post",
      headers,
      body,
    },
    LABEL,
    timeoutMs,
    options.signal,
  );
  const data = await readJsonResponse<ChatCompletion>(response, LABEL);
  return extractMessageContent(data);
};

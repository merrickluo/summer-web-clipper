import { REQUEST_TIMEOUT_MS, fetchWithTimeout, readJsonResponse } from "../http";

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

const post = async (
  url: string,
  apikey: string,
  payload: any = {},
  timeoutMs: number = REQUEST_TIMEOUT_MS,
): Promise<Response> => {
  const body = JSON.stringify(payload);
  const headers: Record<string, string> = {
    "content-type": "application/json",
    authorization: `Bearer ${apikey}`,
  };

  if (url.includes("opencode.ai")) {
    headers["x-opencode-session"] = `summer-${await hash(body)}`;
  }

  return fetchWithTimeout(
    url,
    {
      method: "post",
      headers,
      body,
    },
    "OpenAI-compatible",
    timeoutMs,
  );
};

interface ChatMessage {
  role: string;
  content: string;
}

interface ChatCompletion {
  choices?: Array<{ message?: { content?: unknown } }>;
}

export const getCompletion = async (
  baseurl: string,
  apikey: string,
  model: string,
  messages: ChatMessage[],
  timeoutMs: number = REQUEST_TIMEOUT_MS,
): Promise<string> => {
  const payload: Record<string, unknown> = { model, messages };
  const url = baseurl + "/v1/chat/completions";
  const response = await post(url, apikey, payload, timeoutMs);
  const data = await readJsonResponse<ChatCompletion>(
    response,
    "OpenAI-compatible",
  );
  const content = data?.choices?.[0]?.message?.content;

  if (typeof content !== "string") {
    throw new Error(
      `OpenAI-compatible response is missing message content: ${JSON.stringify(
        data,
      ).slice(0, 300)}`,
    );
  }

  return content;
};

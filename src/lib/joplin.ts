import { fetchWithTimeout, readJsonResponse } from "./http";
import { Doc } from "./readbility";

export const JOPLIN_PORTS = Array.from({ length: 11 }, (_, i) => 41184 + i);
export const DEFAULT_NOTE_TEMPLATE = "{summary}\n\n[Source]({url})";
export const AUTH_TIMEOUT_MS = 120_000;
export const AUTH_POLL_INTERVAL_MS = 1_000;
const PING_TIMEOUT_MS = 1_000;
const NOTEBOOK_PAGE_SIZE = 100;

export interface JoplinSettings {
  port?: number;
  token?: string;
  notebookId?: string;
  template?: string;
}

export interface NoteSettings {
  notebookId: string;
  template?: string;
}

export interface JoplinNote {
  title: string;
  body: string;
  source_url: string;
  parent_id: string;
  source_application: string;
}

export interface JoplinNotebook {
  id: string;
  title: string;
}

export interface AuthCheck {
  status: "waiting" | "accepted" | "rejected";
  token?: string;
}

interface ClipData {
  title?: string;
  url: string;
  summary?: string;
  text?: string;
}

const clipKeys: Array<keyof ClipData> = ["url", "title", "summary", "text"];

export const clipperUrl = (port: number, path: string) =>
  `http://127.0.0.1:${port}/${path}`;

export const renderTemplate = (template: string, data: ClipData) => {
  let result = template;

  for (const key of clipKeys) {
    result = result.replaceAll(`{${key}}`, data[key] ?? "");
  }

  return result;
};

export const buildNote = (
  { doc, summary }: { doc: Doc; summary?: string },
  settings: NoteSettings,
): JoplinNote => {
  const title = doc.title.trim() || "Untitled note";

  return {
    title,
    body: renderTemplate(settings.template || DEFAULT_NOTE_TEMPLATE, {
      title,
      url: doc.url,
      summary,
      text: doc.textContent,
    }),
    source_url: doc.url,
    parent_id: settings.notebookId,
    source_application: "Summer Web Clipper",
  };
};

const pingPort = async (port: number) => {
  try {
    const response = await fetchWithTimeout(
      clipperUrl(port, "ping"),
      {},
      "Joplin",
      PING_TIMEOUT_MS,
    );

    return (await response.text()) === "JoplinClipperServer";
  } catch {
    return false;
  }
};

export const findClipperPort = async (configuredPort?: number) => {
  const ports =
    configuredPort === undefined
      ? JOPLIN_PORTS
      : [
          configuredPort,
          ...JOPLIN_PORTS.filter((port) => port !== configuredPort),
        ];

  for (const port of ports) {
    if (await pingPort(port)) {
      return port;
    }
  }

  throw new Error(
    "Joplin Web Clipper is not reachable. Start Joplin and enable the Web Clipper service.",
  );
};

export const requestAuthToken = async (port: number) => {
  const response = await fetchWithTimeout(
    clipperUrl(port, "auth"),
    { method: "POST" },
    "Joplin authorization",
  );
  const data = await readJsonResponse<{ auth_token?: string }>(
    response,
    "Joplin authorization",
  );

  if (!data.auth_token) {
    throw new Error("Joplin did not return an authorization token");
  }

  return data.auth_token;
};

export const checkAuthToken = async (
  port: number,
  authToken: string,
): Promise<AuthCheck> => {
  const response = await fetchWithTimeout(
    clipperUrl(
      port,
      `auth/check?auth_token=${encodeURIComponent(authToken)}`,
    ),
    {},
    "Joplin authorization",
  );

  return readJsonResponse<AuthCheck>(response, "Joplin authorization");
};

export const verifyToken = async (port: number, token: string) => {
  const response = await fetchWithTimeout(
    clipperUrl(port, `auth/check?token=${encodeURIComponent(token)}`),
    {},
    "Joplin authorization",
  );
  const data = await readJsonResponse<{ valid?: boolean }>(
    response,
    "Joplin authorization",
  );

  return data.valid === true;
};

interface WaitForAuthOptions {
  timeoutMs?: number;
  intervalMs?: number;
  check?: () => Promise<AuthCheck>;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
}

export const waitForAuth = async (
  port: number,
  authToken: string,
  options: WaitForAuthOptions = {},
): Promise<string> => {
  const timeoutMs = options.timeoutMs ?? AUTH_TIMEOUT_MS;
  const intervalMs = options.intervalMs ?? AUTH_POLL_INTERVAL_MS;
  const check = options.check ?? (() => checkAuthToken(port, authToken));
  const sleep =
    options.sleep ??
    ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const now = options.now ?? Date.now;
  const deadline = now() + timeoutMs;

  while (now() < deadline) {
    const result = await check();

    if (result.status === "accepted" && result.token) {
      return result.token;
    }

    if (result.status === "rejected") {
      throw new Error("Joplin rejected the authorization request");
    }

    if (now() >= deadline) {
      break;
    }

    await sleep(intervalMs);
  }

  throw new Error("Timed out waiting for Joplin authorization");
};

export const listNotebooks = async (
  port: number,
  token: string,
): Promise<JoplinNotebook[]> => {
  const notebooks: JoplinNotebook[] = [];

  for (let page = 1; ; page += 1) {
    const response = await fetchWithTimeout(
      clipperUrl(
        port,
        `folders?token=${encodeURIComponent(token)}&fields=id,title&limit=${NOTEBOOK_PAGE_SIZE}&page=${page}`,
      ),
      {},
      "Joplin notebook list",
    );
    const data = await readJsonResponse<{
      items?: JoplinNotebook[];
      has_more?: boolean;
    }>(response, "Joplin notebook list");

    notebooks.push(...(data.items ?? []));

    if (!data.has_more) {
      return notebooks;
    }
  }
};

export const createNote = async (
  port: number,
  token: string,
  note: JoplinNote,
) => {
  const response = await fetchWithTimeout(
    clipperUrl(port, `notes?token=${encodeURIComponent(token)}`),
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(note),
    },
    "Joplin note creation",
  );

  return readJsonResponse<{ id: string }>(response, "Joplin note creation");
};

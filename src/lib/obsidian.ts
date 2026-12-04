import { Doc } from "./readbility";

export type ObsidianWriteMode = "create" | "append" | "overwrite";

export interface ObsidianSettings {
  vault?: string;
  folder?: string;
  noteName?: string;
  template?: string;
  mode?: ObsidianWriteMode;
  useClipboard?: boolean;
  silent?: boolean;
}

export interface ObsidianClip {
  doc: Doc;
  summary?: string;
}

export interface ObsidianClipData {
  title: string;
  url: string;
  summary: string;
  text: string;
  author: string;
  site: string;
  date: string;
}

export interface ObsidianExportPlan {
  uri: string;
  content: string;
  useClipboard: boolean;
}

export const DEFAULT_NOTE_NAME = "{{title}}";
export const DEFAULT_NOTE_TEMPLATE = [
  "---",
  "source: {{url}}",
  "created: {{date}}",
  "---",
  "",
  "{{summary}}",
].join("\n");

export const OBSIDIAN_TEMPLATE_VARIABLES = [
  "{{url}}",
  "{{title}}",
  "{{summary}}",
  "{{text}}",
  "{{author}}",
  "{{site}}",
  "{{date}}",
] as const;

const MAX_FILENAME_LENGTH = 150;
const INVALID_FILENAME_CHARS = /[\u0000-\u001f\\/:*?"<>|#^[\]]+/g;
const TEMPLATE_TOKEN =
  /\{\{(url|title|summary|text|author|site|date)\}\}|\{(url|title|summary|text|author|site|date)\}/g;

export const formatLocalDate = (date: Date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export const sanitizeFileName = (raw: string): string => {
  const cleaned = raw
    .replace(INVALID_FILENAME_CHARS, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s.]+|[\s.]+$/g, "")
    .replace(/\.md$/i, "")
    .slice(0, MAX_FILENAME_LENGTH)
    .replace(/^[\s.]+|[\s.]+$/g, "");

  return cleaned || "Untitled note";
};

export const normalizeFolder = (folder?: string): string => {
  if (!folder) {
    return "";
  }

  return folder
    .split(/[/\\]+/)
    .map((segment) =>
      segment
        .replace(INVALID_FILENAME_CHARS, " ")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter((segment) => segment !== "" && segment !== "." && segment !== "..")
    .join("/");
};

export const renderTemplate = (
  template: string,
  data: ObsidianClipData,
): string =>
  template.replace(
    TEMPLATE_TOKEN,
    (
      _match,
      doubleKey?: keyof ObsidianClipData,
      singleKey?: keyof ObsidianClipData,
    ) => {
      const key = (doubleKey ?? singleKey)!;
      return data[key] ?? "";
    },
  );

const buildQuery = (params: Array<[string, string]>): string =>
  params
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join("&");

export const isObsidianUri = (url: unknown): url is string =>
  typeof url === "string" && url.startsWith("obsidian://");

export const buildObsidianExport = (
  { doc, summary }: ObsidianClip,
  settings: ObsidianSettings = {},
  now: Date = new Date(),
): ObsidianExportPlan => {
  const title = doc.title?.trim() || "Untitled note";
  const data: ObsidianClipData = {
    title,
    url: doc.url,
    summary: summary ?? "",
    text: doc.textContent ?? "",
    author: doc.byline ?? "",
    site: doc.siteName ?? "",
    date: formatLocalDate(now),
  };

  const noteNameTemplate = settings.noteName?.trim() || DEFAULT_NOTE_NAME;
  const fileName = sanitizeFileName(renderTemplate(noteNameTemplate, data));
  const folder = normalizeFolder(settings.folder);
  const content = renderTemplate(
    settings.template?.trim() ? settings.template : DEFAULT_NOTE_TEMPLATE,
    data,
  );
  const useClipboard = settings.useClipboard ?? true;

  const params: Array<[string, string]> = [];
  const vault = settings.vault?.trim();
  if (vault) {
    params.push(["vault", vault]);
  }

  if (folder) {
    params.push(["file", `${folder}/${fileName}`]);
  } else {
    params.push(["name", fileName]);
  }

  if (settings.mode === "append") {
    params.push(["append", "true"]);
  } else if (settings.mode === "overwrite") {
    params.push(["overwrite", "true"]);
  }

  if (settings.silent) {
    params.push(["silent", "true"]);
  }

  if (useClipboard) {
    params.push(["clipboard", "true"]);
  } else {
    params.push(["content", content]);
  }

  return {
    uri: `obsidian://new?${buildQuery(params)}`,
    content,
    useClipboard,
  };
};

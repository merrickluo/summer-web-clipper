import { isProbablyReaderable, Readability } from "@mozilla/readability";
import { resolveLanguage } from "./language";
import { fetchYoutubeTranscript, YoutubeTranscript } from "./youtube";

export interface Doc {
  title: string;
  byline: string;
  textContent: string;
  length: number;
  excerpt: string;
  siteName: string;

  readable: boolean;
  url: string;
  language: string;

  youtube?: boolean; // indicate document is a youtube video
  summary?: string;
}

interface ParsedDoc {
  title?: string | null;
  byline?: string | null;
  textContent?: string | null;
  length?: number | null;
  excerpt?: string | null;
  siteName?: string | null;
}

const orEmpty = (value: string | null | undefined): string => value ?? "";

const emptyDoc = {
  title: "",
  byline: "",
  textContent: "",
  length: 0,
  excerpt: "",
  siteName: "",
  readable: false,
  url: "",
  language: "en",
};

export const youtubeDoc = (
  transcript: YoutubeTranscript,
  url: string,
  fallbackTitle: string,
): Doc => {
  const textContent = transcript.transcript.map(({ text }) => text).join(" ");

  return {
    ...emptyDoc,
    url,
    readable: true,
    youtube: true,
    title: transcript.metadata.title || fallbackTitle,
    language: transcript.metadata.language,
    textContent,
    length: textContent.length,
  };
};

export const normalizeDoc = (
  parsed: ParsedDoc,
  url: string,
  readable: boolean,
  language: string,
): Doc => ({
  title: orEmpty(parsed.title),
  byline: orEmpty(parsed.byline),
  textContent: orEmpty(parsed.textContent),
  length: parsed.length ?? 0,
  excerpt: orEmpty(parsed.excerpt),
  siteName: orEmpty(parsed.siteName),
  url,
  readable,
  language,
});

// this needs to be run in content script
export const parseDocument = async (
  isYoutube: boolean,
  url: string,
  doc: Document = document,
): Promise<Doc> => {
  if (isYoutube) {
    return getYoutubeTranscript(url, doc.title);
  }

  const readable = isProbablyReaderable(doc);
  const cloneDoc = doc.cloneNode(true) as Document;
  const swcRoot = cloneDoc.getElementById("swc-root");
  swcRoot?.remove();
  const parsedDoc = new Readability(cloneDoc).parse();

  if (parsedDoc == null) {
    throw new Error("readability parse failed");
  }

  const langInfo = (await chrome.i18n.detectLanguage(
    parsedDoc.textContent ?? "",
  )) as unknown as chrome.i18n.LanguageDetectionResult;
  const language = resolveLanguage(
    langInfo.languages,
    doc.documentElement.lang,
  );

  return normalizeDoc(parsedDoc, url, readable, language);
};

const getYoutubeTranscript = async (
  url: string,
  fallbackTitle: string,
): Promise<Doc> =>
  youtubeDoc(await fetchYoutubeTranscript(url), url, fallbackTitle);

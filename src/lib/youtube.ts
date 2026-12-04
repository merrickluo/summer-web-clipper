import { fetchWithTimeout, readJsonResponse } from "./http";
import { DEFAULT_LANGUAGE, baseTag } from "./language";

export interface YoutubeTranscript {
  transcript: Array<{ text: string }>;
  metadata: { title: string; language: string };
}

interface YoutubePage {
  clientVersion: string;
  context: unknown;
  title: string;
  language: string;
}

interface YoutubeConfig {
  INNERTUBE_CLIENT_VERSION?: string;
  INNERTUBE_CONTEXT?: unknown;
}

interface CaptionTrack {
  languageCode?: string;
}

interface PlayerResponse {
  videoDetails?: { title?: string };
  captions?: {
    playerCaptionsTracklistRenderer?: {
      captionTracks?: CaptionTrack[];
      audioTracks?: Array<{ defaultCaptionTrackIndex?: number }>;
      defaultAudioTrackIndex?: number;
    };
  };
}

const panelEndpoint =
  "https://www.youtube.com/youtubei/v1/get_panel?prettyPrint=false";

const panelId = "PAmodern_transcript_view";

const matchJson = (html: string, pattern: RegExp): unknown => {
  const match = html.match(pattern);

  return match ? JSON.parse(match[1]) : undefined;
};

const collect = (node: unknown, key: string, found: any[] = []): any[] => {
  if (Array.isArray(node)) {
    node.forEach((item) => collect(item, key, found));

    return found;
  }

  if (!node || typeof node !== "object") {
    return found;
  }

  for (const [name, value] of Object.entries(node as Record<string, unknown>)) {
    if (name === key && value) {
      found.push(value);
    }
    collect(value, key, found);
  }

  return found;
};

const readConfig = (html: string): YoutubeConfig => {
  const blocks = [...html.matchAll(/ytcfg\.set\((\{.+?\})\);/gs)].map(
    (match) => match[1],
  );
  const block = blocks.find((it) => it.includes("INNERTUBE_CLIENT_VERSION"));

  if (!block) {
    throw new Error("YouTube page has no innertube config");
  }

  return JSON.parse(block) as YoutubeConfig;
};

const readLanguage = (player: PlayerResponse | undefined): string => {
  const renderer = player?.captions?.playerCaptionsTracklistRenderer;
  const tracks = renderer?.captionTracks ?? [];
  const audioTracks = renderer?.audioTracks ?? [];
  const defaultAudio = audioTracks[renderer?.defaultAudioTrackIndex ?? 0];
  const defaultCaption = defaultAudio?.defaultCaptionTrackIndex;

  return baseTag(
    tracks[defaultCaption ?? -1]?.languageCode ??
      tracks[0]?.languageCode ??
      DEFAULT_LANGUAGE,
  );
};

export const parseYoutubePage = (html: string): YoutubePage => {
  const config = readConfig(html);
  const player = matchJson(
    html,
    /ytInitialPlayerResponse\s*=\s*(\{.+?\});\s*(?:var|<\/script>)/s,
  ) as PlayerResponse | undefined;

  if (!config.INNERTUBE_CLIENT_VERSION) {
    throw new Error("YouTube page has no innertube config");
  }

  return {
    clientVersion: config.INNERTUBE_CLIENT_VERSION,
    context: config.INNERTUBE_CONTEXT,
    title: player?.videoDetails?.title ?? "",
    language: readLanguage(player),
  };
};

const videoIdPattern =
  /(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/;

export const parseVideoId = (url: string): string | undefined =>
  url.match(videoIdPattern)?.[1];

const varint = (value: number): number[] => {
  const bytes: number[] = [];

  while (value > 0x7f) {
    bytes.push((value & 0x7f) | 0x80);
    value >>>= 7;
  }
  bytes.push(value);

  return bytes;
};

// Params for the transcript panel: proto field 149 { video_id: 1, view: 3 = 2 }.
export const transcriptParams = (videoId: string): string => {
  const id = [...new TextEncoder().encode(videoId)];
  const inner = [0x0a, id.length, ...id, 0x18, 0x02];
  const bytes = [
    ...varint((149 << 3) | 2),
    ...varint(inner.length),
    ...inner,
  ];

  return btoa(String.fromCharCode(...bytes));
};

export const parsePanelTranscript = (response: unknown): string[] => {
  const texts = collect(response, "transcriptSegmentViewModel")
    .map((segment) => segment?.simpleText)
    .filter(
      (text): text is string => typeof text === "string" && text.length > 0,
    );

  if (texts.length === 0) {
    throw new Error("invalid transcript found");
  }

  return texts;
};

const readText = async (input: string, label: string): Promise<string> => {
  const response = await fetchWithTimeout(
    input,
    { credentials: "same-origin" },
    label,
  );

  if (!response.ok) {
    throw new Error(`${label} request failed (${response.status})`);
  }

  return await response.text();
};

export const fetchYoutubeTranscript = async (
  url: string,
): Promise<YoutubeTranscript> => {
  const videoId = parseVideoId(url);

  if (!videoId) {
    throw new Error("YouTube url has no video id");
  }

  const page = parseYoutubePage(await readText(url, "YouTube page"));
  const response = await fetchWithTimeout(
    panelEndpoint,
    {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "content-type": "application/json",
        "x-youtube-client-name": "1",
        "x-youtube-client-version": page.clientVersion,
      },
      body: JSON.stringify({
        panelId,
        params: transcriptParams(videoId),
        context: page.context,
      }),
    },
    "YouTube transcript",
  );
  const texts = parsePanelTranscript(
    await readJsonResponse(response, "YouTube transcript"),
  );

  return {
    transcript: texts.map((text) => ({ text })),
    metadata: { title: page.title, language: page.language },
  };
};

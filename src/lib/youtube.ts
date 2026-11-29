import { readJsonResponse } from "./http";

export interface YoutubeTranscript {
  transcript: Array<{ text: string }>;
  metadata: { title: string; language: string };
}

interface YoutubePage {
  apiKey: string;
  clientVersion: string;
  context: unknown;
  params: string;
  title: string;
  language: string;
}

interface YoutubeConfig {
  INNERTUBE_API_KEY?: string;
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

const transcriptEndpoint = (apiKey: string) =>
  `https://www.youtube.com/youtubei/v1/get_transcript?key=${apiKey}&prettyPrint=false`;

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
  const block = blocks.find((it) => it.includes("INNERTUBE_API_KEY"));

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

  return (
    tracks[defaultCaption ?? -1]?.languageCode ??
    tracks[0]?.languageCode ??
    "en"
  );
};

const readParams = (html: string): string => {
  const initialData = matchJson(
    html,
    /ytInitialData\s*=\s*(\{.+?\});\s*(?:var|<\/script>)/s,
  );
  const endpoint = collect(initialData, "getTranscriptEndpoint")[0];
  const params = endpoint?.params;

  if (typeof params !== "string" || !params) {
    throw new Error("YouTube page has no transcript panel");
  }

  return params;
};

export const parseYoutubePage = (html: string): YoutubePage => {
  const config = readConfig(html);
  const player = matchJson(
    html,
    /ytInitialPlayerResponse\s*=\s*(\{.+?\});\s*(?:var|<\/script>)/s,
  ) as PlayerResponse | undefined;

  if (!config.INNERTUBE_API_KEY || !config.INNERTUBE_CLIENT_VERSION) {
    throw new Error("YouTube page has no innertube config");
  }

  return {
    apiKey: config.INNERTUBE_API_KEY,
    clientVersion: config.INNERTUBE_CLIENT_VERSION,
    context: config.INNERTUBE_CONTEXT,
    params: readParams(html),
    title: player?.videoDetails?.title ?? "",
    language: readLanguage(player),
  };
};

const readSegmentText = (segment: any): string =>
  segment?.snippet?.runs?.map((run: any) => run?.text ?? "").join("") ??
  segment?.snippet?.simpleText ??
  "";

const readContinuation = (response: unknown): string | undefined => {
  for (const group of collect(response, "continuations")) {
    for (const entry of Array.isArray(group) ? group : [group]) {
      const token =
        entry?.nextContinuationData?.continuation ??
        entry?.reloadContinuationData?.continuation ??
        entry?.continuationCommand?.token;

      if (typeof token === "string" && token) {
        return token;
      }
    }
  }

  return undefined;
};

export const parseTranscript = (
  response: unknown,
): { texts: string[]; continuation?: string } => {
  const texts = collect(response, "transcriptSegmentRenderer")
    .map(readSegmentText)
    .filter((text: string) => text.length > 0);

  if (texts.length === 0) {
    throw new Error("invalid transcript found");
  }

  return { texts, continuation: readContinuation(response) };
};

const readText = async (input: string, label: string): Promise<string> => {
  const response = await fetch(input, { credentials: "same-origin" });

  if (!response.ok) {
    throw new Error(`${label} request failed (${response.status})`);
  }

  return await response.text();
};

export const fetchYoutubeTranscript = async (
  url: string,
): Promise<YoutubeTranscript> => {
  const page = parseYoutubePage(await readText(url, "YouTube page"));
  const endpoint = transcriptEndpoint(page.apiKey);
  const headers = {
    "content-type": "application/json",
    "x-youtube-client-name": "1",
    "x-youtube-client-version": page.clientVersion,
  };

  const request = async (payload: Record<string, unknown>) => {
    const response = await fetch(endpoint, {
      method: "POST",
      credentials: "same-origin",
      headers,
      body: JSON.stringify(payload),
    });

    return parseTranscript(
      await readJsonResponse<unknown>(response, "YouTube transcript"),
    );
  };

  const first = await request({ context: page.context, params: page.params });
  const texts = [...first.texts];
  let continuation = first.continuation;

  while (continuation) {
    const next = await request({ context: page.context, continuation });

    if (next.texts.length === 0) {
      break;
    }

    texts.push(...next.texts);

    if (next.continuation === continuation) {
      break;
    }

    continuation = next.continuation;
  }

  return {
    transcript: texts.map((text) => ({ text })),
    metadata: { title: page.title, language: page.language },
  };
};

import {
  fetchYoutubeTranscript,
  parsePanelTranscript,
  parseVideoId,
  parseYoutubePage,
  transcriptParams,
} from "./youtube";

const originalFetch = globalThis.fetch;
const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});

afterAll(() => {
  globalThis.fetch = originalFetch;
});

const clientVersion = "2.20260101.00.00";

const page = ({
  tracks = [
    { languageCode: "ar", vssId: ".ar" },
    { languageCode: "en", vssId: ".en" },
  ] as Array<Record<string, unknown>>,
  defaultCaptionTrackIndex = 1,
  audioTracks = [{ defaultCaptionTrackIndex }] as Array<Record<string, unknown>>,
  version = clientVersion,
} = {}) => `
<html><head><title>Fallback title</title></head><body><script>
ytcfg.set({"INNERTUBE_API_KEY":"TEST_KEY","INNERTUBE_CLIENT_VERSION":"${version}","INNERTUBE_CONTEXT":{"client":{"clientName":"WEB","clientVersion":"${version}","hl":"en","gl":"US"}}});
</script><script>
var ytInitialPlayerResponse = ${JSON.stringify({
  videoDetails: { title: "A video" },
  captions: {
    playerCaptionsTracklistRenderer: { captionTracks: tracks, audioTracks },
  },
})};
</script></body></html>
`;

const panelResponse = (texts: string[]) => ({
  content: {
    engagementPanelSectionListRenderer: {
      content: {
        sectionListRenderer: {
          contents: [
            {
              itemSectionRenderer: {
                contents: texts.map((text) => ({
                  macroMarkersPanelItemViewModel: {
                    item: {
                      timelineItemViewModel: {
                        contentItems: [
                          {
                            transcriptSegmentViewModel: {
                              simpleText: text,
                              style:
                                "TIMELINE_VIEW_STYLE_MODERN_INLINE_TIMESTAMPS",
                            },
                          },
                        ],
                      },
                    },
                  },
                })),
              },
            },
          ],
        },
      },
    },
  },
});

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

const htmlResponse = (body: string, status = 200) =>
  new Response(body, {
    status,
    headers: { "content-type": "text/html; charset=utf-8" },
  });

describe("parseYoutubePage", () => {
  test("reads the client version, context, title and language", () => {
    expect(parseYoutubePage(page())).toEqual({
      clientVersion,
      context: {
        client: { clientName: "WEB", clientVersion, hl: "en", gl: "US" },
      },
      title: "A video",
      language: "en",
    });
  });

  test("takes the language of the default caption track", () => {
    expect(parseYoutubePage(page()).language).toBe("en");
  });

  test("falls back to the first caption track without a default index", () => {
    const html = page({
      audioTracks: [],
      tracks: [{ languageCode: "de" }, { languageCode: "fr" }],
    });

    expect(parseYoutubePage(html).language).toBe("de");
  });

  test("takes the base of a regional caption track", () => {
    const html = page({
      audioTracks: [],
      tracks: [{ languageCode: "pt-BR" }],
    });

    expect(parseYoutubePage(html).language).toBe("pt");
  });

  test("falls back to en when the video has no caption tracks", () => {
    const html = page({ audioTracks: [], tracks: [] });

    expect(parseYoutubePage(html).language).toBe("en");
  });

  test("rejects when the page has no innertube config", () => {
    expect(() => parseYoutubePage("<html></html>")).toThrow(
      "YouTube page has no innertube config",
    );
  });
});

describe("parseVideoId", () => {
  test.each([
    ["https://www.youtube.com/watch?v=O1mqYPqLYZo", "O1mqYPqLYZo"],
    [
      "https://www.youtube.com/watch?list=PL123&v=O1mqYPqLYZo&t=10",
      "O1mqYPqLYZo",
    ],
    ["https://youtu.be/O1mqYPqLYZo?t=3", "O1mqYPqLYZo"],
    ["https://www.youtube.com/shorts/O1mqYPqLYZo", "O1mqYPqLYZo"],
    ["https://www.youtube.com/embed/O1mqYPqLYZo", "O1mqYPqLYZo"],
    ["https://www.youtube.com/live/O1mqYPqLYZo", "O1mqYPqLYZo"],
    ["https://example.com/watch?v=O1mqYPqLYZo", undefined],
    ["https://www.youtube.com/", undefined],
  ])("%s -> %s", (url, expected) => {
    expect(parseVideoId(url)).toBe(expected);
  });
});

describe("transcriptParams", () => {
  test("encodes field 149 with the video id and the panel view", () => {
    expect(transcriptParams("MqqWxZLzWQM")).toBe(
      "qgkPCgtNcXFXeFpMeldRTRgC",
    );
  });

  test("encodes another video id", () => {
    expect(transcriptParams("aircAruvnKk")).toBe("qgkPCgthaXJjQXJ1dm5LaxgC");
  });
});

describe("parsePanelTranscript", () => {
  test("collects the merged transcript paragraphs in order", () => {
    expect(parsePanelTranscript(panelResponse(["first", "second"]))).toEqual([
      "first",
      "second",
    ]);
  });

  test("finds segments in renamed wrappers", () => {
    const response = {
      outer: [{ inner: { transcriptSegmentViewModel: { simpleText: "x" } } }],
    };

    expect(parsePanelTranscript(response)).toEqual(["x"]);
  });

  test("rejects when the panel has no segments", () => {
    expect(() => parsePanelTranscript({ content: {} })).toThrow(
      "invalid transcript found",
    );
  });
});

describe("fetchYoutubeTranscript", () => {
  const url = "https://www.youtube.com/watch?v=aircAruvnKk";

  test("reads the transcript panel through get_panel", async () => {
    fetchMock
      .mockResolvedValueOnce(htmlResponse(page()))
      .mockResolvedValueOnce(jsonResponse(panelResponse(["hello ", "world"])));

    await expect(fetchYoutubeTranscript(url)).resolves.toEqual({
      transcript: [{ text: "hello " }, { text: "world" }],
      metadata: { title: "A video", language: "en" },
    });

    expect(fetchMock).toHaveBeenNthCalledWith(1, url, {
      credentials: "same-origin",
      signal: expect.any(AbortSignal),
    });
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "https://www.youtube.com/youtubei/v1/get_panel?prettyPrint=false",
      {
        method: "POST",
        credentials: "same-origin",
        signal: expect.any(AbortSignal),
        headers: {
          "content-type": "application/json",
          "x-youtube-client-name": "1",
          "x-youtube-client-version": clientVersion,
        },
        body: JSON.stringify({
          panelId: "PAmodern_transcript_view",
          params: "qgkPCgthaXJjQXJ1dm5LaxgC",
          context: {
            client: { clientName: "WEB", clientVersion, hl: "en", gl: "US" },
          },
        }),
      },
    );
  });

  test("rejects when the page request fails", async () => {
    fetchMock.mockResolvedValueOnce(htmlResponse("nope", 404));

    await expect(fetchYoutubeTranscript(url)).rejects.toThrow(
      "YouTube page request failed (404)",
    );
  });

  test("rejects when the panel request fails", async () => {
    fetchMock
      .mockResolvedValueOnce(htmlResponse(page()))
      .mockResolvedValueOnce(jsonResponse({ error: "bad" }, 400));

    await expect(fetchYoutubeTranscript(url)).rejects.toThrow(
      "YouTube transcript request failed (400)",
    );
  });

  test("rejects when the panel has no transcript", async () => {
    fetchMock
      .mockResolvedValueOnce(htmlResponse(page()))
      .mockResolvedValueOnce(jsonResponse(panelResponse([])));

    await expect(fetchYoutubeTranscript(url)).rejects.toThrow(
      "invalid transcript found",
    );
  });

  test("rejects when the url has no video id", async () => {
    await expect(
      fetchYoutubeTranscript("https://www.youtube.com/"),
    ).rejects.toThrow("YouTube url has no video id");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

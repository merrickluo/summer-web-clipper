import {
  fetchYoutubeTranscript,
  parseTranscript,
  parseYoutubePage,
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

const page = ({
  tracks = [
    { languageCode: "ar", vssId: ".ar" },
    { languageCode: "en", vssId: ".en" },
  ] as Array<Record<string, unknown>>,
  defaultCaptionTrackIndex = 1,
  audioTracks = [{ defaultCaptionTrackIndex }] as Array<Record<string, unknown>>,
  panels = [
    {
      engagementPanelSectionListRenderer: {
        panelIdentifier: "engagement-panel-searchable-transcript",
        content: {
          continuationItemRenderer: {
            continuationEndpoint: {
              getTranscriptEndpoint: { params: "TRANSCRIPT_PARAMS" },
            },
          },
        },
      },
    },
  ] as Array<Record<string, unknown>>,
} = {}) => `
<html><head><title>Fallback title</title></head><body><script>
ytcfg.set({"INNERTUBE_API_KEY":"TEST_KEY","INNERTUBE_CLIENT_VERSION":"2.20260101.00.00","INNERTUBE_CONTEXT":{"client":{"clientName":"WEB","clientVersion":"2.20260101.00.00","hl":"en","gl":"US"}}});
</script><script>
var ytInitialPlayerResponse = ${JSON.stringify({
  videoDetails: { title: "A video" },
  captions: {
    playerCaptionsTracklistRenderer: { captionTracks: tracks, audioTracks },
  },
})};
</script><script>
var ytInitialData = ${JSON.stringify({ engagementPanels: panels })};
</script></body></html>
`;

const segment = (text: string, extra: Record<string, unknown> = {}) => ({
  transcriptSegmentRenderer: {
    startMs: "0",
    endMs: "1000",
    snippet: { runs: [{ text }] },
    ...extra,
  },
});

const transcriptResponse = (
  segments: Array<Record<string, unknown>>,
  continuations: Array<Record<string, unknown>> = [],
) => ({
  actions: [
    {
      updateEngagementPanelAction: {
        targetId: "engagement-panel-searchable-transcript",
        content: {
          transcriptRenderer: {
            content: {
              transcriptSearchPanelRenderer: {
                body: {
                  transcriptSegmentListRenderer: {
                    initialSegments: segments,
                    continuations,
                  },
                },
              },
            },
          },
        },
      },
    },
  ],
});

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

const htmlResponse = (body: string, status = 200) =>
  new Response(body, {
    status,
    headers: { "content-type": "text/html; charset=utf-8" },
  });

const nextContinuation = (token: string) => ({
  nextContinuationData: { continuation: token },
});

describe("parseYoutubePage", () => {
  test("reads the innertube key, client version, context and transcript params", () => {
    const parsed = parseYoutubePage(page());

    expect(parsed.apiKey).toBe("TEST_KEY");
    expect(parsed.clientVersion).toBe("2.20260101.00.00");
    expect(parsed.context).toEqual({
      client: {
        clientName: "WEB",
        clientVersion: "2.20260101.00.00",
        hl: "en",
        gl: "US",
      },
    });
    expect(parsed.params).toBe("TRANSCRIPT_PARAMS");
    expect(parsed.title).toBe("A video");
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

  test("falls back to en when the video has no caption tracks", () => {
    const html = page({ audioTracks: [], tracks: [] });

    expect(parseYoutubePage(html).language).toBe("en");
  });

  test("rejects when the page has no transcript panel", () => {
    expect(() => parseYoutubePage(page({ panels: [] }))).toThrow(
      "YouTube page has no transcript panel",
    );
  });
});

describe("parseTranscript", () => {
  test("collects the text of every segment", () => {
    const response = transcriptResponse([
      segment("hello "),
      segment("world"),
    ]);

    expect(parseTranscript(response)).toEqual({
      texts: ["hello ", "world"],
      continuation: undefined,
    });
  });

  test("joins multiple runs of one segment", () => {
    const response = transcriptResponse([
      {
        transcriptSegmentRenderer: {
          snippet: { runs: [{ text: "foo " }, { text: "bar" }] },
        },
      },
    ]);

    expect(parseTranscript(response).texts).toEqual(["foo bar"]);
  });

  test("reads simpleText snippets", () => {
    const response = transcriptResponse([
      { transcriptSegmentRenderer: { snippet: { simpleText: "plain" } } },
    ]);

    expect(parseTranscript(response).texts).toEqual(["plain"]);
  });

  test("finds segments in deeply nested or renamed wrappers", () => {
    const response = {
      actions: [
        {
          appendContinuationItemsAction: {
            continuationItems: [{ wrapper: { inner: [segment("nested")] } }],
          },
        },
      ],
    };

    expect(parseTranscript(response).texts).toEqual(["nested"]);
  });

  test("rejects when the response has no segments", () => {
    expect(() => parseTranscript({ actions: [] })).toThrow(
      "invalid transcript found",
    );
  });

  test("returns the continuation token when more segments exist", () => {
    const response = transcriptResponse(
      [segment("first")],
      [nextContinuation("TOKEN")],
    );

    expect(parseTranscript(response)).toEqual({
      texts: ["first"],
      continuation: "TOKEN",
    });
  });
});

describe("fetchYoutubeTranscript", () => {
  const url = "https://www.youtube.com/watch?v=aircAruvnKk";

  test("finds the transcript through the innertube transcript endpoint", async () => {
    fetchMock
      .mockResolvedValueOnce(htmlResponse(page()))
      .mockResolvedValueOnce(
        jsonResponse(transcriptResponse([segment("hello "), segment("world")])),
      );

    await expect(fetchYoutubeTranscript(url)).resolves.toEqual({
      transcript: [{ text: "hello " }, { text: "world" }],
      metadata: { title: "A video", language: "en" },
    });

    expect(fetchMock).toHaveBeenNthCalledWith(1, url, {
      credentials: "same-origin",
    });
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "https://www.youtube.com/youtubei/v1/get_transcript?key=TEST_KEY&prettyPrint=false",
      {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "content-type": "application/json",
          "x-youtube-client-name": "1",
          "x-youtube-client-version": "2.20260101.00.00",
        },
        body: JSON.stringify({
          context: {
            client: {
              clientName: "WEB",
              clientVersion: "2.20260101.00.00",
              hl: "en",
              gl: "US",
            },
          },
          params: "TRANSCRIPT_PARAMS",
        }),
      },
    );
  });

  test("follows continuations and appends their segments", async () => {
    fetchMock
      .mockResolvedValueOnce(htmlResponse(page()))
      .mockResolvedValueOnce(
        jsonResponse(
          transcriptResponse([segment("first")], [nextContinuation("TOKEN")]),
        ),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          actions: [
            {
              appendContinuationItemsAction: {
                continuationItems: [segment("second")],
              },
            },
          ],
        }),
      );

    const transcript = await fetchYoutubeTranscript(url);

    expect(transcript.transcript).toEqual([
      { text: "first" },
      { text: "second" },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[2][1]?.body).toBe(
      JSON.stringify({
        context: {
          client: {
            clientName: "WEB",
            clientVersion: "2.20260101.00.00",
            hl: "en",
            gl: "US",
          },
        },
        continuation: "TOKEN",
      }),
    );
  });

  test("stops when a continuation repeats the same token", async () => {
    fetchMock
      .mockResolvedValueOnce(htmlResponse(page()))
      .mockResolvedValueOnce(
        jsonResponse(
          transcriptResponse([segment("first")], [nextContinuation("TOKEN")]),
        ),
      )
      .mockResolvedValueOnce(
        jsonResponse(
          transcriptResponse([segment("second")], [nextContinuation("TOKEN")]),
        ),
      );

    const transcript = await fetchYoutubeTranscript(url);

    expect(transcript.transcript).toEqual([
      { text: "first" },
      { text: "second" },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  test("rejects when the page request fails", async () => {
    fetchMock.mockResolvedValueOnce(htmlResponse("nope", 404));

    await expect(fetchYoutubeTranscript(url)).rejects.toThrow(
      "YouTube page request failed (404)",
    );
  });

  test("rejects when the transcript request fails", async () => {
    fetchMock
      .mockResolvedValueOnce(htmlResponse(page()))
      .mockResolvedValueOnce(jsonResponse({ error: "bad" }, 400));

    await expect(fetchYoutubeTranscript(url)).rejects.toThrow(
      "YouTube transcript request failed (400)",
    );
  });

  test("rejects when the transcript is empty", async () => {
    fetchMock
      .mockResolvedValueOnce(htmlResponse(page()))
      .mockResolvedValueOnce(jsonResponse({ actions: [] }));

    await expect(fetchYoutubeTranscript(url)).rejects.toThrow(
      "invalid transcript found",
    );
  });
});

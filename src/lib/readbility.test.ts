import { normalizeDoc, youtubeDoc } from "./readbility";

const URL = "https://example.com/article";

const emptyFields = {
  title: "",
  byline: "",
  textContent: "",
  excerpt: "",
  siteName: "",
};

const nullFields = {
  title: null,
  byline: null,
  textContent: null,
  excerpt: null,
  siteName: null,
};

const undefinedFields = {
  title: undefined,
  byline: undefined,
  textContent: undefined,
  excerpt: undefined,
  siteName: undefined,
};

describe("normalizeDoc", () => {
  test("passes through present fields", () => {
    const parsed = {
      title: "A title",
      byline: "A byline",
      textContent: "Some content",
      length: 12,
      excerpt: "An excerpt",
      siteName: "Example",
    };

    expect(normalizeDoc(parsed, URL, true, "en")).toEqual({
      ...parsed,
      url: URL,
      readable: true,
      language: "en",
    });
  });

  test("turns null string fields into empty strings", () => {
    expect(normalizeDoc({ ...nullFields, length: null }, URL, false, "fr")).toEqual({
      ...emptyFields,
      length: 0,
      url: URL,
      readable: false,
      language: "fr",
    });
  });

  test("turns undefined string fields into empty strings", () => {
    expect(
      normalizeDoc({ ...undefinedFields, length: undefined }, URL, true, "de"),
    ).toEqual({
      ...emptyFields,
      length: 0,
      url: URL,
      readable: true,
      language: "de",
    });
  });

  test("drops a raw content field", () => {
    const parsed = { title: "A title", content: "<p>x</p>" };

    const doc = normalizeDoc(parsed, URL, true, "en");

    expect(doc).not.toHaveProperty("content");
  });

  test("treats missing fields as empty", () => {
    expect(normalizeDoc({}, URL, false, "es")).toEqual({
      ...emptyFields,
      length: 0,
      url: URL,
      readable: false,
      language: "es",
    });
  });
});

describe("youtubeDoc", () => {
  const transcript = {
    transcript: [{ text: "hello" }, { text: "world" }],
    metadata: { title: "A video", language: "de" },
  };

  test("joins the segments and keeps the detected language", () => {
    expect(youtubeDoc(transcript, URL, "tab title")).toEqual({
      ...emptyFields,
      url: URL,
      readable: true,
      youtube: true,
      title: "A video",
      language: "de",
      textContent: "hello world",
      length: 11,
    });
  });

  test("falls back to the tab title and keeps the transcript language", () => {
    const doc = youtubeDoc(
      { transcript: [{ text: "hi" }], metadata: { title: "", language: "ja" } },
      URL,
      "tab title",
    );

    expect(doc.title).toBe("tab title");
    expect(doc.language).toBe("ja");
  });
});

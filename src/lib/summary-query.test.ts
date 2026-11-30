import { canAutoSummarize, summaryQueryOptions } from "./summary-query";
import type { Doc } from "@lib/readbility";

const doc = { url: "https://example.com/article", title: "Article" } as Doc;

describe("canAutoSummarize", () => {
  test("auto summary on and document parsed -> true", () => {
    expect(canAutoSummarize(true, doc)).toBe(true);
  });

  test("auto summary on but document not parsed -> false", () => {
    expect(canAutoSummarize(true, undefined)).toBe(false);
  });

  test("auto summary off with parsed document -> false", () => {
    expect(canAutoSummarize(false, doc)).toBe(false);
  });

  test("auto summary undefined -> false", () => {
    expect(canAutoSummarize(undefined, doc)).toBe(false);
    expect(canAutoSummarize(undefined, undefined)).toBe(false);
  });
});

describe("summaryQueryOptions", () => {
  test("enables the query when auto summary can run", () => {
    expect(summaryQueryOptions(true, doc)).toEqual({
      enabled: true,
      retry: false,
    });
  });

  test("disables the query without a document", () => {
    expect(summaryQueryOptions(true, undefined).enabled).toBe(false);
  });

  test("never retries a failed summary", () => {
    expect(summaryQueryOptions(true, doc).retry).toBe(false);
  });
});

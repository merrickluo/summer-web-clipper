import {
  COPY_FEEDBACK_MS,
  copyText,
  feedbackLabel,
  resetAfter,
  type CopyFeedback,
} from "./clipboard";

describe("resetAfter", () => {
  const copied: CopyFeedback = { type: "copied", at: 1000 };

  test("keeps the copied feedback before the ttl elapses", () => {
    expect(resetAfter(copied, 1000 + COPY_FEEDBACK_MS - 1)).toEqual(copied);
  });

  test("resets once the ttl elapsed", () => {
    expect(resetAfter(copied, 1000 + COPY_FEEDBACK_MS)).toEqual({
      type: "idle",
    });
  });

  test("leaves idle and error feedback alone", () => {
    expect(resetAfter({ type: "idle" }, 9999)).toEqual({ type: "idle" });
    expect(resetAfter({ type: "error" }, 9999)).toEqual({ type: "error" });
  });

  test("honors a custom ttl", () => {
    expect(resetAfter(copied, 1001, 1)).toEqual({ type: "idle" });
  });
});

describe("feedbackLabel", () => {
  test("labels each state", () => {
    expect(feedbackLabel({ type: "idle" })).toBe("Copy");
    expect(feedbackLabel({ type: "copied", at: 0 })).toBe("Copied");
    expect(feedbackLabel({ type: "error" })).toBe("Copy failed");
  });
});

describe("copyText", () => {
  test("writes the text with the injected writer", async () => {
    const writer = jest.fn().mockResolvedValue(undefined);

    await copyText("hello", writer);

    expect(writer).toHaveBeenCalledWith("hello");
  });
});

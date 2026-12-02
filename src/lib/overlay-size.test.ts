import {
  OVERLAY_COLLAPSE_HEIGHT,
  OVERLAY_COLLAPSE_WIDTH,
  OVERLAY_MAX_HEIGHT,
  OVERLAY_MAX_WIDTH,
  OVERLAY_MIN_HEIGHT,
  OVERLAY_MIN_WIDTH,
  clampOverlaySize,
  parseOverlaySize,
  resizeFromDrag,
  resizeFromKeys,
  restoreOverlaySize,
  shouldAutoCollapse,
} from "./overlay-size";

const viewport = { width: 1440, height: 900 };

describe("parseOverlaySize", () => {
  test("accepts finite positive numbers", () => {
    expect(parseOverlaySize({ width: 400, height: 500 })).toEqual({
      width: 400,
      height: 500,
    });
  });

  test.each([
    null,
    undefined,
    "400x500",
    42,
    true,
    [],
    {},
    { width: "400", height: 500 },
    { width: 400 },
    { height: 500 },
    { width: NaN, height: 500 },
    { width: Infinity, height: 500 },
    { width: -1, height: 500 },
    { width: 0, height: 500 },
    { width: 400, height: -500 },
  ])("ignores corrupt stored values like %p", (value) => {
    expect(parseOverlaySize(value)).toBeNull();
  });
});

describe("clampOverlaySize", () => {
  test("clamps non-positive dimensions to a positive floor", () => {
    expect(clampOverlaySize({ width: 0, height: -10 }, viewport)).toEqual({
      width: 1,
      height: 1,
    });
  });

  test("allows resizing freely up to the viewport bounds", () => {
    expect(clampOverlaySize({ width: 1000, height: 800 }, viewport)).toEqual({
      width: 1000,
      height: 800,
    });
    expect(clampOverlaySize({ width: 120, height: 150 }, viewport)).toEqual({
      width: 120,
      height: 150,
    });
  });

  test("caps at the viewport minus edge margin", () => {
    expect(clampOverlaySize({ width: 2000, height: 2000 }, viewport)).toEqual({
      width: 1424,
      height: 884,
    });
  });

  test("fits narrow viewports", () => {
    expect(
      clampOverlaySize({ width: 400, height: 500 }, { width: 360, height: 600 }),
    ).toEqual({ width: 344, height: 500 });
  });
});

describe("resizeFromDrag", () => {
  const start = { width: 400, height: 500 };

  test("grows toward the top-left for negative deltas", () => {
    expect(resizeFromDrag(start, { dx: -20, dy: -30 }, viewport)).toEqual({
      width: 420,
      height: 530,
    });
  });

  test("shrinks for positive deltas", () => {
    expect(resizeFromDrag(start, { dx: 40, dy: 60 }, viewport)).toEqual({
      width: 360,
      height: 440,
    });
  });

  test("clamps to a positive floor when dragged past zero", () => {
    expect(resizeFromDrag(start, { dx: 500, dy: 600 }, viewport)).toEqual({
      width: 1,
      height: 1,
    });
  });

  test("grows freely up to the viewport bounds", () => {
    expect(resizeFromDrag(start, { dx: -500, dy: -500 }, viewport)).toEqual({
      width: 900,
      height: 884,
    });
  });

  test("clamps to the viewport bounds", () => {
    expect(
      resizeFromDrag(start, { dx: -500, dy: -500 }, { width: 360, height: 600 }),
    ).toEqual({ width: 344, height: 584 });
  });

  test("keeps odd deltas without rounding", () => {
    expect(resizeFromDrag(start, { dx: 7.5, dy: -3.25 }, viewport)).toEqual({
      width: 392.5,
      height: 503.25,
    });
  });

  test("leaves the size unchanged for a zero delta", () => {
    expect(resizeFromDrag(start, { dx: 0, dy: 0 }, viewport)).toEqual(start);
  });
});

describe("resizeFromKeys", () => {
  const start = { width: 400, height: 500 };

  test("grows with ArrowUp and ArrowLeft by one step", () => {
    expect(resizeFromKeys(start, "ArrowUp", viewport)).toEqual({
      width: 400,
      height: 516,
    });
    expect(resizeFromKeys(start, "ArrowLeft", viewport)).toEqual({
      width: 416,
      height: 500,
    });
  });

  test("shrinks with ArrowDown and ArrowRight by one step", () => {
    expect(resizeFromKeys(start, "ArrowDown", viewport)).toEqual({
      width: 400,
      height: 484,
    });
    expect(resizeFromKeys(start, "ArrowRight", viewport)).toEqual({
      width: 384,
      height: 500,
    });
  });

  test("uses the larger step with shift", () => {
    expect(resizeFromKeys(start, "ArrowUp", viewport, true)).toEqual({
      width: 400,
      height: 564,
    });
    expect(resizeFromKeys(start, "ArrowLeft", viewport, true)).toEqual({
      width: 464,
      height: 500,
    });
  });

  test("clamps key adjustments to viewport bounds", () => {
    expect(
      resizeFromKeys({ width: 1, height: 1 }, "ArrowDown", viewport),
    ).toEqual({ width: 1, height: 1 });
    expect(
      resizeFromKeys({ width: 1424, height: 884 }, "ArrowUp", viewport, true),
    ).toEqual({ width: 1424, height: 884 });
  });
});

describe("restoreOverlaySize", () => {
  test("clamps valid stored sizes to the viewport", () => {
    expect(
      restoreOverlaySize({ width: 10000, height: 10000 }, viewport),
    ).toEqual({ width: 1424, height: 884 });
  });

  test("ignores corrupt stored values", () => {
    expect(restoreOverlaySize({ width: "400", height: 500 }, viewport)).toBeNull();
  });
});

describe("shouldAutoCollapse", () => {
  test("collapses when width or height drops below the threshold", () => {
    expect(
      shouldAutoCollapse({ width: OVERLAY_COLLAPSE_WIDTH - 1, height: 400 }),
    ).toBe(true);
    expect(
      shouldAutoCollapse({ width: 400, height: OVERLAY_COLLAPSE_HEIGHT - 1 }),
    ).toBe(true);
  });

  test("stays open at or above the threshold", () => {
    expect(
      shouldAutoCollapse({
        width: OVERLAY_COLLAPSE_WIDTH,
        height: OVERLAY_COLLAPSE_HEIGHT,
      }),
    ).toBe(false);
  });
});

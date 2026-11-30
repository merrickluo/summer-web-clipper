import {
  OVERLAY_MAX_HEIGHT,
  OVERLAY_MAX_WIDTH,
  OVERLAY_MIN_HEIGHT,
  OVERLAY_MIN_WIDTH,
  clampOverlaySize,
  parseOverlaySize,
  restoreOverlaySize,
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
  test("enforces minimum sizes", () => {
    expect(clampOverlaySize({ width: 10, height: 10 }, viewport)).toEqual({
      width: OVERLAY_MIN_WIDTH,
      height: OVERLAY_MIN_HEIGHT,
    });
  });

  test("caps at the preferred maximums", () => {
    expect(clampOverlaySize({ width: 2000, height: 2000 }, viewport)).toEqual({
      width: OVERLAY_MAX_WIDTH,
      height: OVERLAY_MAX_HEIGHT,
    });
  });

  test("keeps sizes inside the bounds", () => {
    expect(clampOverlaySize({ width: 400, height: 500 }, viewport)).toEqual({
      width: 400,
      height: 500,
    });
  });

  test("fits narrow viewports", () => {
    expect(
      clampOverlaySize({ width: 400, height: 500 }, { width: 360, height: 600 }),
    ).toEqual({ width: 344, height: 500 });
  });
});

describe("restoreOverlaySize", () => {
  test("clamps valid stored sizes", () => {
    expect(
      restoreOverlaySize({ width: 10000, height: 10000 }, viewport),
    ).toEqual({ width: OVERLAY_MAX_WIDTH, height: OVERLAY_MAX_HEIGHT });
  });

  test("ignores corrupt stored values", () => {
    expect(restoreOverlaySize({ width: "400", height: 500 }, viewport)).toBeNull();
  });
});

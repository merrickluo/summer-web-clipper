import fs from "fs";
import path from "path";

import { contrastRatio } from "./contrast";

describe("contrastRatio", () => {
  test("black on white is 21:1", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
  });

  test("identical colors are 1:1", () => {
    expect(contrastRatio("#9ca3af", "#9ca3af")).toBeCloseTo(1, 5);
  });
});

describe("secondary theme token", () => {
  const css = fs.readFileSync(
    path.join(process.cwd(), "src/pages/style.css"),
    "utf8",
  );
  const match = css.match(/--color-secondary:\s*(#[0-9a-fA-F]{6})/);

  test("is declared as a hex color", () => {
    expect(match).not.toBeNull();
  });

  test("meets WCAG AA (>= 4.5:1) on white", () => {
    expect(contrastRatio("#ffffff", match![1])).toBeGreaterThanOrEqual(4.5);
  });
});

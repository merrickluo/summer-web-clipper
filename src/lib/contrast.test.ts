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

describe("muted theme token", () => {
  const css = fs.readFileSync(
    path.join(process.cwd(), "src/pages/style.css"),
    "utf8",
  );
  const lightMatch = css.match(/@theme\s*\{[^}]*--color-muted:\s*(#[0-9a-fA-F]{6})/);
  const darkMatch = css.match(
    /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{[\s\S]*?--color-muted:\s*(#[0-9a-fA-F]{6})/,
  );

  test("is declared as a hex color for light mode", () => {
    expect(lightMatch).not.toBeNull();
  });

  test("meets WCAG AA (>= 4.5:1) on white in light mode", () => {
    expect(contrastRatio("#ffffff", lightMatch![1])).toBeGreaterThanOrEqual(4.5);
  });

  test("is overridden as a hex color for dark mode", () => {
    expect(darkMatch).not.toBeNull();
  });

  test("meets WCAG AA (>= 4.5:1) on dark surfaces in dark mode", () => {
    // DaisyUI dark base-100 (~#1d232a) and Tailwind v4 gray-800 (~#1e2939)
    expect(contrastRatio("#1d232a", darkMatch![1])).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio("#1e2939", darkMatch![1])).toBeGreaterThanOrEqual(4.5);
  });
});

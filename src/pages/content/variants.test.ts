import fs from "fs";
import path from "path";

const VARIANTS = [
  "hover",
  "focus",
  "focus-visible",
  "active",
  "disabled",
  "dark",
  "sm",
  "md",
  "lg",
  "xl",
];

const wrongOrder = new RegExp(`\\b(${VARIANTS.join("|")}):swc:`, "g");

const sourceFiles = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    if (!/\.(tsx?|css)$/.test(entry.name)) return [];
    return [full];
  });

describe("tailwind variant prefix order", () => {
  test("variants come before the swc prefix", () => {
    const offenders = sourceFiles(path.join(process.cwd(), "src")).flatMap(
      (file) => {
        const matches = fs.readFileSync(file, "utf8").match(wrongOrder) ?? [];
        return matches.length === 0
          ? []
          : [`${path.relative(process.cwd(), file)}: ${matches.join(", ")}`];
      },
    );

    expect(offenders).toEqual([]);
  });
});

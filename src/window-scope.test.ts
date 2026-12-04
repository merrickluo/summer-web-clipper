import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const SRC_ROOT = path.resolve(process.cwd(), "src");

const ALLOWED_WINDOW_FILES = new Set([
  "pages/content/window.ts",
  "pages/options/window.ts",
]);

const collectSourceFiles = (dir: string): string[] => {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(full));
    } else if (
      /\.(ts|tsx)$/.test(entry.name) &&
      !/\.test\.(ts|tsx)$/.test(entry.name)
    ) {
      files.push(full);
    }
  }
  return files;
};

const usesWindowGlobal = (filePath: string, source: string): boolean => {
  const scriptKind = filePath.endsWith(".tsx")
    ? ts.ScriptKind.TSX
    : ts.ScriptKind.TS;
  const sourceFile = ts.createSourceFile(
    filePath,
    source,
    ts.ScriptTarget.Latest,
    true,
    scriptKind,
  );

  let found = false;

  const visit = (node: ts.Node) => {
    if (found) {
      return;
    }

    if (ts.isInterfaceDeclaration(node) && node.name.text === "Window") {
      found = true;
      return;
    }

    if (ts.isIdentifier(node) && node.text === "window") {
      const parent = node.parent;
      const isPropertyName =
        (ts.isPropertyAccessExpression(parent) && parent.name === node) ||
        (ts.isPropertyAssignment(parent) && parent.name === node) ||
        (ts.isPropertySignature(parent) && parent.name === node) ||
        (ts.isMethodDeclaration(parent) && parent.name === node) ||
        (ts.isImportSpecifier(parent) && parent.propertyName === node);
      if (!isPropertyName) {
        found = true;
        return;
      }
    }

    ts.forEachChild(node, visit);
  };

  visit(sourceFile);
  return found;
};

describe("window global usage boundary", () => {
  test("detects direct window usage and global Window augmentation", () => {
    expect(usesWindowGlobal("a.ts", "const x = window.location.href;")).toBe(
      true,
    );
    expect(
      usesWindowGlobal("a.ts", "interface Window { foo: string; }"),
    ).toBe(true);
    expect(usesWindowGlobal("a.ts", 'import { foo } from "./window";')).toBe(
      false,
    );
    expect(usesWindowGlobal("a.ts", "const x = obj.window;")).toBe(false);
  });

  test("restricts direct `window` references to page window adapters", () => {
    const violations: string[] = [];

    for (const file of collectSourceFiles(SRC_ROOT)) {
      const rel = path.relative(SRC_ROOT, file).split(path.sep).join("/");
      if (ALLOWED_WINDOW_FILES.has(rel)) {
        continue;
      }

      const source = fs.readFileSync(file, "utf8");
      if (usesWindowGlobal(file, source)) {
        violations.push(rel);
      }
    }

    expect(violations).toEqual([]);
  });
});

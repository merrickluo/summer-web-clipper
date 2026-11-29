import fs from "fs";
import path from "path";

describe("content stylesheet", () => {
  test("does not include the daisyui plugin", () => {
    const css = fs.readFileSync(
      path.join(process.cwd(), "src/pages/content/style.css"),
      "utf8",
    );

    expect(css).not.toContain('@plugin "daisyui"');
  });
});

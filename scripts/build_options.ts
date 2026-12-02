import fs from "fs";
import path from "path";
import esbuild, { BuildOptions, Plugin } from "esbuild";
import stylePlugin from "esbuild-style-plugin";
import postcss from "postcss";

import { createRequire } from "node:module";
const require = createRequire(import.meta.url);

const pages = ["content", "background", "options"];
const files = ["index.tsx", "index.ts"];

const postcssPlugins = () => [
  require("@tailwindcss/postcss"),
  require("@thedutchcoder/postcss-rem-to-px"),
];

const inlineCssPlugin = (minify: boolean): Plugin => ({
  name: "inline-css-plugin",
  setup(build) {
    build.onResolve({ filter: /\.css\?inline$/ }, (args) => {
      const cleanPath = args.path.replace(/\?inline$/, "");
      return {
        path: path.resolve(args.resolveDir, cleanPath),
        namespace: "inline-css",
      };
    });

    build.onLoad({ filter: /.*/, namespace: "inline-css" }, async (args) => {
      const source = await fs.promises.readFile(args.path, "utf8");
      const processed = await postcss(postcssPlugins()).process(source, {
        from: args.path,
      });

      const transformed = await esbuild.transform(processed.css, {
        loader: "css",
        minify,
      });

      const watchFiles = [args.path];
      for (const msg of processed.messages) {
        if (msg.type === "dependency" && msg.file) {
          watchFiles.push(msg.file);
        }
      }

      return {
        contents: `export default ${JSON.stringify(transformed.code)};`,
        loader: "js",
        watchFiles,
      };
    });
  },
});

export function loadBuildOptions(
  displayVersion: string,
  debug = false,
): BuildOptions[] {
  return pages.map((page) => {
    let entryPoints = [];
    for (const file of files) {
      const entryPoint = `src/pages/${page}/${file}`;

      if (fs.existsSync(entryPoint)) {
        entryPoints.push(entryPoint);
      }
    }

    return {
      entryPoints: entryPoints,
      bundle: true,
      minify: !debug,
      sourcemap: debug,
      outfile: `public/dist/${page}.js`,
      define: {
        __APP_VERSION__: JSON.stringify(displayVersion),
      },
      plugins: [
        inlineCssPlugin(!debug),
        stylePlugin({
          postcss: {
            plugins: postcssPlugins(),
          },
        }),
      ],
    };
  });
}

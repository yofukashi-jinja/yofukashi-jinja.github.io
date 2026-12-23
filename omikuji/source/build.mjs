// 静的HTML版の再ビルド: src/ から ../assets/app.js と ../assets/app.css を生成する。
// このフォルダで `bun install && bun build.mjs` を実行する。
// assets/night-shrine.webp（ヒーロー画像）と ../videos.json は上書きしない。
import { rename, rm, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import tailwindPlugin from "bun-plugin-tailwind";

const here = dirname(fileURLToPath(import.meta.url));
const assetsDir = join(here, "..", "assets");

async function bundle(entrypoint, outName, plugins) {
  const result = await Bun.build({
    entrypoints: [join(here, "src", entrypoint)],
    outdir: assetsDir,
    target: "browser",
    format: "esm",
    minify: true,
    define: { "process.env.NODE_ENV": '"production"' },
    plugins,
  });
  if (!result.success) {
    for (const log of result.logs) console.error(log);
    process.exit(1);
  }
  const output = result.outputs[0];
  if (!output) {
    console.error(`no output for ${entrypoint}`);
    process.exit(1);
  }
  const dest = join(assetsDir, outName);
  if (output.path !== dest) {
    await rm(dest, { force: true });
    await rename(output.path, dest);
  }
  console.log(`${outName}: ${(await stat(dest)).size} bytes`);
}

await bundle("main.tsx", "app.js", []);
await bundle("theme.css", "app.css", [tailwindPlugin]);

// Bundles src/ and assets/ into one self-contained index.html.
//
//   node tools/build.mjs            writes ./index.html (the page GitHub Pages serves)
//   node tools/build.mjs --check    fails if ./index.html is not up to date with src/
//   node tools/build.mjs --serve    rebuilds on every reload at http://localhost:8080
//   node tools/build.mjs --debug    writes .build/debug.html, readable and with test hooks
import { build } from "esbuild";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const flag = (name) => process.argv.includes(`--${name}`);

const bundle = async (entry, { debug = false, sourcemap = false } = {}) => {
  const result = await build({
    absWorkingDir: root,
    entryPoints: [entry],
    bundle: true,
    write: false,
    outdir: ".build",
    format: "iife",
    target: "es2022",
    charset: "utf8",
    minify: !debug,
    sourcemap: sourcemap && "inline",
    legalComments: "none",
    logLevel: "warning",
    define: { __DEBUG__: String(debug) },
    loader: {
      ".gz": "base64",
      ".mp3": "base64",
      ".webp": "dataurl",
      ".jpg": "dataurl",
      ".woff2": "dataurl",
    },
  });
  return result.outputFiles[0].text;
};

const buildPage = async (options) => {
  const [page, styles, script] = await Promise.all([
    readFile(`${root}/src/index.html`, "utf8"),
    bundle("src/styles/index.css", options),
    bundle("src/main.js", options),
  ]);
  return page
    .replace("<!-- build:styles -->", () => `<style>${styles.trim()}</style>`)
    .replace(
      "<!-- build:script -->",
      () => `<script>${script.replaceAll("</script", "<\\/script")}</script>`,
    );
};

const size = (text) => `${(Buffer.byteLength(text) / 1e6).toFixed(1)} MB`;

if (flag("serve")) {
  const port = Number(process.env.PORT) || 8080;
  createServer(async (request, response) => {
    const path = new URL(request.url, "http://localhost").pathname;
    if (path !== "/" && path !== "/index.html") {
      response.writeHead(404).end();
      return;
    }
    try {
      const html = await buildPage({ debug: true, sourcemap: true });
      response.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
      response.end(html);
    } catch (error) {
      response.writeHead(500, { "content-type": "text/plain; charset=utf-8" }).end(String(error.message));
    }
  }).listen(port, () => console.log(`http://localhost:${port}  (kodu kaydet, sayfayı yenile)`));
} else if (flag("check")) {
  const same = (await buildPage()) === (await readFile(`${root}/index.html`, "utf8"));
  console.log(same ? "index.html güncel." : "index.html eski: npm run build çalıştır.");
  process.exitCode = same ? 0 : 1;
} else if (flag("debug")) {
  await mkdir(`${root}/.build`, { recursive: true });
  const html = await buildPage({ debug: true });
  await writeFile(`${root}/.build/debug.html`, html);
  console.log(`.build/debug.html  ${size(html)}`);
} else {
  const html = await buildPage();
  await writeFile(`${root}/index.html`, html);
  console.log(`index.html  ${size(html)}`);
}

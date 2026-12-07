/**
 * Dev tool: headless Chromium renderer for the realistic figures.
 *   node src/three/roll/dev/sheet.mjs --all --out docs/3d-poses-real.png --cols 6 --w 340 --h 300
 *   node src/three/roll/dev/sheet.mjs --ids closed.bottom --views "0,20;90,20;180,20" --out /tmp/closed.png
 *   node src/three/roll/dev/sheet.mjs --prefix mount. --each /tmp/mount
 * Flags: --ids a,b | --all | --prefix x   --views "az,el;…"   --each <dir>   --dark   --chrome <path>
 */
import * as fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import puppeteer from "puppeteer-core";

const root = fileURLToPath(new URL("../../../../", import.meta.url));
const args = process.argv.slice(2);
const flag = name => args.includes(`--${name}`);
const val = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };

const work = fs.mkdtempSync(path.join(os.tmpdir(), "lh-real-sheet-"));
await build({
  entryPoints: [path.join(root, "src/three/roll/dev/sheet.ts")], bundle: true, format: "iife", platform: "browser",
  target: "es2022", outfile: path.join(work, "sheet.js"), absWorkingDir: root, logLevel: "warning",
});
const modelRoot = path.join(root, "assets/models");
fs.mkdirSync(path.join(work, "assets", "models"), { recursive: true });
fs.cpSync(modelRoot, path.join(work, "assets", "models"), { recursive: true });
fs.writeFileSync(path.join(work, "index.html"), "<!doctype html><meta charset=utf-8><body style=\"margin:0\"><script src=sheet.js></script>");

const mime = { ".js": "text/javascript", ".html": "text/html", ".glb": "model/gltf-binary" };
const server = http.createServer((req, res) => {
  if (req.url === "/favicon.ico") { res.writeHead(204); res.end(); return; }
  const file = path.join(work, decodeURIComponent(req.url.split("?")[0] === "/" ? "/index.html" : req.url.split("?")[0]));
  if (!file.startsWith(work) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": mime[path.extname(file)] ?? "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const port = server.address().port;

const defaultChrome = path.join(os.homedir(), "Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing");
const browser = await puppeteer.launch({
  executablePath: val("chrome", defaultChrome), headless: true,
  args: ["--ignore-gpu-blocklist", "--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const page = await browser.newPage();
  page.on("console", m => { if (m.type() === "error" || m.type() === "warning") console.log("[page]", m.text()); });
  page.on("pageerror", e => console.log("[pageerror]", e.message));
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.waitForFunction(() => window.lhRealPoseIds, { timeout: 20000 });
  await page.evaluate(() => window.lhReady);
  let ids = await page.evaluate(() => window.lhRealPoseIds());
  if (val("ids")) ids = val("ids").split(",");
  else if (val("prefix")) ids = ids.filter(id => id.startsWith(val("prefix")));
  else if (flag("positions")) ids = ids.filter(id => !id.startsWith("kf."));
  else if (!flag("all")) ids = ids.slice(0, 12);
  const views = val("views") ? val("views").split(";").map(s => s.split(",").map(Number)) : undefined;
  const w = Number(val("w", 340)), h = Number(val("h", 300));
  const each = val("each");
  if (each) {
    fs.mkdirSync(each, { recursive: true });
    for (const id of ids) {
      for (const [i, view] of (views ?? [[undefined, undefined]]).entries()) {
        const url = await page.evaluate((id, options) => window.lhRealOne(id, options), id, { w, h, az: view?.[0], el: view?.[1], dark: flag("dark") });
        const file = path.join(each, `${id.replaceAll(".", "_")}${views ? `-${i}` : ""}.png`);
        fs.writeFileSync(file, Buffer.from(url.split(",")[1], "base64"));
      }
    }
    console.log(`Rendered ${ids.length} pose(s) → ${each}`);
  } else {
    const options = { cols: Number(val("cols", 6)), w, h, dark: flag("dark"), labels: !flag("no-labels"), views };
    const url = await page.evaluate((ids, options) => window.lhRealSheet(ids, options), ids, options);
    const outFile = path.resolve(val("out", "/tmp/lh-real-sheet.png"));
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, Buffer.from(url.split(",")[1], "base64"));
    console.log(`Rendered ${ids.length} pose(s) → ${outFile}`);
  }
} finally {
  await browser.close();
  server.close();
  fs.rmSync(work, { recursive: true, force: true });
}

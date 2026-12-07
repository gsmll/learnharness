/**
 * Dev tool: render poses headlessly (Chromium + WebGL) to a PNG contact sheet.
 *   node src/three/dev/render.mjs --out docs/3d-poses.png --all --cols 8 --w 300 --h 240
 *   node src/three/dev/render.mjs --out /tmp/p.png --ids mount.top,side.top --views "90,18;0,25;180,18" --w 480 --h 380
 * Flags: --ids a,b | --all | --prefix closed.   --views "az,el;az,el"   --dark   --no-labels   --chrome <path>
 */
import * as fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import puppeteer from "puppeteer-core";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const args = process.argv.slice(2);
const flag = name => args.includes(`--${name}`);
const val = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };

const work = fs.mkdtempSync(path.join(os.tmpdir(), "lh3d-sheet-"));
await build({ entryPoints: [path.join(root, "src/three/dev/sheet.ts")], bundle: true, format: "iife", platform: "browser", target: "es2022", outfile: path.join(work, "sheet.js"), absWorkingDir: root, logLevel: "warning" });
fs.writeFileSync(path.join(work, "index.html"), "<!doctype html><meta charset=utf-8><body><script src=sheet.js></script>");

const defaultChrome = path.join(os.homedir(), "Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing");
const browser = await puppeteer.launch({
  executablePath: val("chrome", defaultChrome), headless: true,
  args: ["--ignore-gpu-blocklist", "--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--allow-file-access-from-files"],
});
try {
  const page = await browser.newPage();
  page.on("console", m => { if (m.type() === "error" || m.type() === "warning") console.log("[page]", m.text()); });
  page.on("pageerror", e => console.log("[pageerror]", e.message));
  await page.goto(`file://${path.join(work, "index.html")}`);
  let ids = await page.evaluate(() => window.lhPoseIds());
  if (val("ids")) ids = val("ids").split(",");
  else if (val("prefix")) ids = ids.filter(id => id.startsWith(val("prefix")));
  else if (!flag("all")) ids = ids.slice(0, 12);
  const views = val("views") ? val("views").split(";").map(s => s.split(",").map(Number)) : undefined;
  const options = { cols: Number(val("cols", 6)), w: Number(val("w", 320)), h: Number(val("h", 260)), dark: flag("dark"), labels: !flag("no-labels"), views };
  const url = await page.evaluate((ids, options) => window.lhSheet(ids, options), ids, options);
  const outFile = path.resolve(val("out", "/tmp/lh3d-sheet.png"));
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, Buffer.from(url.split(",")[1], "base64"));
  console.log(`Rendered ${ids.length} pose(s) → ${outFile}`);
} finally {
  await browser.close();
  fs.rmSync(work, { recursive: true, force: true });
}

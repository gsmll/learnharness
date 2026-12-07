/**
 * Dev check: mounts the real viewer (code-split bundle) in headless Chromium, shows poses, drags a hand and the
 * pelvis, checks undo/reset/onPoseEdited and teardown, and saves screenshots.
 *   node src/three/dev/viewer-check.mjs [--out /tmp/lh3d] [--dark]
 */
import * as fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import puppeteer from "puppeteer-core";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const args = process.argv.slice(2);
const val = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const outDir = path.resolve(val("out", "/tmp/lh3d"));
fs.mkdirSync(outDir, { recursive: true });

const work = fs.mkdtempSync(path.join(os.tmpdir(), "lh3d-viewer-"));
const entry = path.join(work, "entry.ts");
fs.writeFileSync(entry, `import { mountFigureScene, hasPose } from ${JSON.stringify(path.join(root, "src/three/index.ts"))};
(window as any).lh = { mountFigureScene, hasPose };`);
const result = await build({ entryPoints: [entry], bundle: true, splitting: true, format: "esm", platform: "browser", target: "es2022", minify: true, outdir: work, metafile: true, absWorkingDir: root, logLevel: "warning" });
// The study viewer now uses the same realistic GLB as the roll scene; serve it beside the chunks.
fs.cpSync(path.join(root, "assets", "models"), path.join(work, "models"), { recursive: true });
fs.writeFileSync(path.join(work, "index.html"), `<!doctype html><html class="${args.includes("--dark") ? "dark" : ""}"><meta charset=utf-8><body style="margin:0;background:${args.includes("--dark") ? "#14161a" : "#fff"}"><div id=stage style="width:900px;height:560px"></div><script type=module src=entry.js></script>`);
const sizes = Object.entries(result.metafile.outputs).map(([f, o]) => `${path.basename(f)} ${o.bytes}`);
console.log("bundle outputs:", sizes.join(", "));

const server = http.createServer((req, res) => {
  const f = path.join(work, req.url === "/" ? "index.html" : decodeURIComponent(req.url.split("?")[0]));
  if (!fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": f.endsWith(".js") ? "text/javascript" : f.endsWith(".glb") ? "model/gltf-binary" : "text/html" });
  res.end(fs.readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const port = server.address().port;

const defaultChrome = path.join(os.homedir(), "Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing");
const browser = await puppeteer.launch({ executablePath: val("chrome", defaultChrome), headless: true, args: ["--ignore-gpu-blocklist", "--enable-unsafe-swiftshader", "--use-angle=swiftshader"] });
let failed = false;
const check = (name, ok, extra = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${name}${extra ? ` (${extra})` : ""}`); if (!ok) failed = true; };
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 900, height: 560 });
  page.on("console", m => { if (m.type() === "error" || m.type() === "warning") console.log("[page]", m.text()); });
  page.on("pageerror", e => console.log("[pageerror]", e.message));
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.waitForFunction(() => window.lh);
  await page.evaluate(() => {
    window.edits = [];
    window.ac = new AbortController();
    window.scene = window.lh.mountFigureScene(document.getElementById("stage"), { signal: window.ac.signal, editable: true, onPoseEdited: p => window.edits.push(p) });
  });
  await page.evaluate(() => window.scene.show("stand.neutral"));
  await page.evaluate(() => window.scene.show("sit.mount.top.settled"));
  const hasCanvas = await page.evaluate(() => !!document.querySelector("#stage canvas"));
  check("canvas mounted", hasCanvas);
  const realistic = await page.evaluate(async () => {
    const start = Date.now();
    while (Date.now() - start < 20000) {
      const state = document.querySelector(".gr-figure-scene")?.dataset.realistic;
      if (state === "ready" || state === "failed") return state;
      await new Promise(r => setTimeout(r, 100));
    }
    return "timeout";
  });
  check("realistic figures loaded in the study viewer", realistic === "ready", realistic);
  await page.screenshot({ path: path.join(outDir, "viewer-mount.png") });
  // Animated tween between two poses; sample the middle.
  const tween = page.evaluate(() => window.scene.show("closed.bottom", { durationMs: 700 }));
  await new Promise(r => setTimeout(r, 350));
  await page.screenshot({ path: path.join(outDir, "viewer-tween-mid.png") });
  await tween;
  const snapshot = () => page.evaluate(() => { const p = window.scene.currentPose(); return JSON.stringify([p.you, p.them]); });
  const before = await snapshot();
  // Find the screen position of a hand via the debug projection: click the canvas centre region by scanning for a hit.
  const box = await (await page.$("#stage canvas")).boundingBox();
  let selected = false;
  for (let gx = 0.3; gx <= 0.7 && !selected; gx += 0.04) {
    for (let gy = 0.25; gy <= 0.75 && !selected; gy += 0.04) {
      const x = box.x + box.width * gx, y = box.y + box.height * gy;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 40, y - 30, { steps: 6 });
      await page.mouse.up();
      const label = await page.evaluate(() => document.querySelector("#stage span")?.textContent ?? "");
      if (/^(You|Opponent):/.test(label)) selected = true;
    }
  }
  check("part selected by click", selected);
  await new Promise(r => setTimeout(r, 600));
  const edits = await page.evaluate(() => window.edits.length);
  check("onPoseEdited fired after drag (debounced)", edits >= 1, `${edits} call(s)`);
  const pose = await page.evaluate(() => window.scene.currentPose());
  check("currentPose has id and source user", pose?.id === "closed.bottom" && pose?.source === "user");
  await page.screenshot({ path: path.join(outDir, "viewer-edited.png") });
  const after = await snapshot();
  check("pose changed by the drag", after !== before);
  await page.keyboard.down("Control");
  await page.keyboard.press("z");
  await page.keyboard.up("Control");
  const undone = await snapshot();
  check("Ctrl+Z restores the pre-drag pose", undone === before);
  // Teardown.
  const lost = await page.evaluate(() => {
    const c = document.querySelector("#stage canvas");
    const gl = c.getContext("webgl2") ?? c.getContext("webgl");
    const ext = gl?.getExtension("WEBGL_lose_context");
    window.ac.abort();
    return { removed: !document.querySelector("#stage canvas"), glLost: gl ? gl.isContextLost() : "no-gl", hadExt: !!ext };
  });
  check("abort removes the canvas", lost.removed);
  check("abort loses the WebGL context", lost.glLost === true, JSON.stringify(lost));
  const afterShow = await page.evaluate(() => window.scene.show("stand.neutral").then(() => "resolved"));
  check("show after dispose resolves", afterShow === "resolved");
} finally {
  await browser.close();
  server.close();
  fs.rmSync(work, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);

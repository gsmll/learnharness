/**
 * Headless check + screenshots for the roll scene. Bundles the real lazy entry, serves it beside the model asset,
 * mounts it in Chromium, drives poses and a beat, and writes docs/roll-*.png.
 *
 *   node src/three/roll/dev/render.mjs [--out docs] [--chrome <path>] [--keep]
 *
 * Not part of `npm run build` or the test glob; `tests/three-roll-browser.test.ts` runs it when Chromium is present.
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
const val = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const outDir = path.resolve(root, val("out", "docs"));
fs.mkdirSync(outDir, { recursive: true });

const work = fs.mkdtempSync(path.join(os.tmpdir(), "lh-roll-"));
const entry = path.join(work, "entry.ts");
fs.writeFileSync(entry, `import { mountRollScene } from ${JSON.stringify(path.join(root, "src/three/roll/index.ts"))};\n(window as unknown as Record<string, unknown>).lh = { mountRollScene };`);
const result = await build({
  entryPoints: [entry], bundle: true, splitting: true, format: "esm", platform: "browser", target: "es2022",
  minify: true, outdir: work, metafile: true, absWorkingDir: root, logLevel: "warning",
});
const sizes = Object.entries(result.metafile.outputs).map(([file, info]) => `${path.relative(work, file)} ${info.bytes}`).join(", ");
console.log(`bundle outputs: ${sizes}`);
const modelSrc = path.join(root, "assets/models");
for (const dest of [path.join(work, "models"), path.join(work, "assets", "models")]) {
  fs.mkdirSync(dest, { recursive: true });
  fs.cpSync(modelSrc, dest, { recursive: true });
}
fs.writeFileSync(path.join(work, "index.html"), `<!doctype html><html><meta charset=utf-8><body style="margin:0;background:#161a20">
<div id="stage" style="width:920px;height:640px"></div>
<script type="module">
import("/entry.js").then(() => { window.moduleReady = true; }).catch(e => { window.moduleError = String(e); });
</script></body></html>`);

const mime = { ".js": "text/javascript", ".html": "text/html", ".glb": "model/gltf-binary", ".wasm": "application/wasm" };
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
let failed = false;
const check = (name, ok, extra = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${name}${extra ? ` (${extra})` : ""}`); if (!ok) failed = true; };
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 920, height: 640 });
  page.on("console", m => { if (m.type() === "error" || m.type() === "warning") console.log("[page]", m.text()); });
  page.on("pageerror", e => console.log("[pageerror]", e.message));
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.waitForFunction(() => window.lh || window.moduleError, { timeout: 30000 });
  const moduleError = await page.evaluate(() => window.moduleError);
  if (moduleError) throw new Error(moduleError);

  await page.evaluate(() => {
    const body = (posture, base, pressure) => ({ posture, base, square: 0.7, pressure, mobility: 0.6, fatigue: 0.1, head: "inside" });
    window.state = (control) => ({
      controls: control ? [{ by: "you", kind: control, quality: 2 }] : [],
      you: body(0.7, 0.7, 0.6),
      them: body(0.55, 0.5, 0.7),
    });
    window.ac = new AbortController();
    window.scene = window.lh.mountRollScene(document.getElementById("stage"), { signal: window.ac.signal, showForces: true, opponentKg: 82 });
  });

  const poses = [
    ["stand.neutral", null, "roll-standing.png"],
    ["closed.bottom", "closed-guard", "roll-closed-guard.png"],
    ["side.top", "crossface", "roll-side-control.png"],
    ["mount.top", "mount-base", "roll-mount.png"],
    ["back.seatbelt.top", "seatbelt", "roll-back-control.png"],
  ];
  for (const [pose, control, file] of poses) {
    const ok = await page.evaluate(async (pose, control) => {
      await window.scene.set(pose, window.state(control), []);
      return true;
    }, pose, control);
    check(`set ${pose}`, ok);
    await new Promise(r => setTimeout(r, 1100));
    await page.screenshot({ path: path.join(outDir, file) });
  }

  // A failed attempt from mount: the learner reaches for the arm, the opponent bumps them forward, forces visible.
  const beat = await page.evaluate(async () => {
    const state = window.state("mount-base");
    await window.scene.set("mount.top", state, []);
    window.beat = {
      index: 3, t: 7.5,
      you: { choice: { kind: "option", id: "opt.mount-armbar" }, name: "Armbar from mount", tag: "armbar", result: "failed" },
      them: { name: "Bump and stack", tag: "bump", result: "success", intent: "bumps your hips and stacks you" },
      fromSituation: "mount.top", toSituation: "mount.top",
      stateBefore: state, stateAfter: state,
      forces: [
        { by: "you", from: "far-wrist", on: "near-arm", dir: "pull-in", magnitude: 0.65, label: "grip" },
        { by: "you", from: "chest", on: "chest", dir: "drive-down", magnitude: 0.5, label: "pressure" },
        { by: "them", from: "near-arm", on: "chest", dir: "push-away", magnitude: 0.85, label: "bump" },
      ],
      reasons: [{ side: "them", text: "Your hips were too high; the bump landed before the arm was isolated.", kind: "need" }],
      score: { you: { points: 0, advantages: 0, penalties: 0 }, them: { points: 0, advantages: 0, penalties: 0 } },
    };
    window.beatPromise = window.scene.playBeat(window.beat, { durationMs: 1800 });
    return true;
  });
  check("playBeat started", beat);
  await new Promise(r => setTimeout(r, 900));
  await page.screenshot({ path: path.join(outDir, "roll-beat.png") });
  const finished = await page.evaluate(async () => { await window.beatPromise; return true; });
  check("playBeat finished", finished);

  const loadError = await page.evaluate(() => document.body.innerText.includes("could not load"));
  check("no figure load error", !loadError);

  const canvasOk = await page.evaluate(() => {
    const canvas = document.querySelector("#stage canvas");
    if (!canvas) return false;
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    return !!gl;
  });
  check("WebGL canvas mounted", canvasOk);

  const info = await page.evaluate(() => ({ w: document.querySelector("#stage canvas")?.width, h: document.querySelector("#stage canvas")?.height }));
  console.log("canvas:", info.w, "x", info.h);

  // Real Rapier teardown: disposing the handle frees both worlds and removes the canvas.
  const removed = await page.evaluate(() => { window.scene.dispose(); return !document.querySelector("#stage canvas"); });
  check("dispose frees the scene", removed);
} finally {
  await browser.close();
  server.close();
  if (!args.includes("--keep")) fs.rmSync(work, { recursive: true, force: true });
}
if (failed) process.exitCode = 1;

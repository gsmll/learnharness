import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const script = path.join(root, "src/three/roll/dev/render.mjs");
const chrome = path.join(os.homedir(), "Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing");
const puppeteer = existsSync(path.join(root, "node_modules", "puppeteer-core")) || existsSync(path.join(root, "..", "..", "node_modules", "puppeteer-core"));
const available = process.platform === "darwin" && existsSync(chrome) && puppeteer;

const SHOTS = ["roll-standing.png", "roll-closed-guard.png", "roll-side-control.png", "roll-mount.png", "roll-back-control.png", "roll-beat.png"];

test("headless roll scene renders both figures, every pose and a beat with force arrows", { skip: !available, timeout: 180_000 }, () => {
  // Committed screenshots in docs/ change only on request (GRAPPLING_UPDATE_DOCS=1); a plain test run must not dirty the tree.
  const docs = process.env.GRAPPLING_UPDATE_DOCS === "1" ? path.join(root, "docs") : mkdtempSync(path.join(os.tmpdir(), "grappling-roll-shots-"));
  const output = execFileSync(process.execPath, [script, "--out", docs, "--chrome", chrome], { cwd: root, stdio: "pipe", timeout: 170_000 }).toString();
  assert.match(output, /PASS set stand\.neutral/);
  assert.match(output, /PASS playBeat finished/);
  assert.match(output, /PASS WebGL canvas mounted/);
  assert.match(output, /PASS no figure load error/);
  assert.match(output, /PASS dispose frees the scene/);
  for (const name of SHOTS) {
    const file = path.join(docs, name);
    assert.ok(existsSync(file), `${name} missing`);
    const size = statSync(file).size;
    // A blank canvas compresses to a few KB; real figures are much larger.
    assert.ok(size > 30_000, `${name} is only ${size} bytes`);
  }
});

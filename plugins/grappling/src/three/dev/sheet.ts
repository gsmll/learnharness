/**
 * Dev-only contact sheet renderer: draws many poses into one canvas with a single WebGL renderer.
 * Bundled to /tmp by `scripts/poses-sheet.mjs`-style tooling, never part of the plugin build.
 * Exposes `window.lhSheet(ids, options)` which returns a PNG data URL.
 */
import * as THREE from "three";
import { Figure } from "../figure.ts";
import { Stage, DARK_THEME, LIGHT_THEME } from "../stage.ts";
import { applyView, fitView, viewFromHint, DEFAULT_AZ, DEFAULT_EL } from "../camera.ts";
import { applyFigurePose } from "../skeleton.ts";
import { resolvePose } from "../../rpg/poses/index.ts";
import { POSES } from "../../rpg/poses/index.ts";

interface SheetOptions { cols?: number; w?: number; h?: number; dark?: boolean; az?: number; el?: number; labels?: boolean; views?: Array<[number, number]> }

async function sheet(ids: string[], o: SheetOptions = {}): Promise<string> {
  const w = o.w ?? 320, h = o.h ?? 260, cols = o.cols ?? 6;
  const views = o.views ?? [[o.az ?? DEFAULT_AZ * 180 / Math.PI, o.el ?? DEFAULT_EL * 180 / Math.PI]];
  const items = ids.flatMap(id => views.map(v => ({ id, v })));
  const rows = Math.ceil(items.length / cols);
  const theme = o.dark ? DARK_THEME : LIGHT_THEME;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const stage = new Stage(theme);
  const you = new Figure("you", theme.you), them = new Figure("them", theme.them);
  stage.scene.add(you.group, them.group);
  const camera = new THREE.PerspectiveCamera(35, w / h, 0.05, 50);
  const out = document.createElement("canvas");
  out.width = cols * w; out.height = rows * h;
  const ctx = out.getContext("2d")!;
  ctx.fillStyle = theme.dark ? "#14161a" : "#f4f6f9";
  ctx.fillRect(0, 0, out.width, out.height);
  let i = 0;
  for (const { id, v } of items) {
    const r = resolvePose(id);
    applyFigurePose(you.skeleton, r.pose.you);
    applyFigurePose(them.skeleton, r.pose.them);
    const pts = [...you.samplePoints(), ...them.samplePoints()];
    const view = r.pose.camera && views.length === 1 && o.az === undefined ? viewFromHint(r.pose.camera.position, r.pose.camera.target) : fitView(pts, v[0] * Math.PI / 180, v[1] * Math.PI / 180, camera.fov, w / h);
    if (r.pose.camera && o.az === undefined && views.length === 1) {
      const fit = fitView(pts, view.az, view.el, camera.fov, w / h);
      view.dist = fit.dist; view.target.copy(fit.target);
    }
    applyView(camera, view);
    renderer.render(stage.scene, camera);
    const x = (i % cols) * w, y = Math.floor(i / cols) * h;
    ctx.drawImage(renderer.domElement, x, y);
    if (o.labels !== false) {
      ctx.font = "13px ui-monospace, Menlo, monospace";
      ctx.fillStyle = theme.dark ? "#e5e7eb" : "#111827";
      ctx.fillText(`${id}${r.kind === "exact" || r.kind === "position" ? "" : ` [${r.kind}]`}`, x + 8, y + 18);
    }
    ctx.strokeStyle = theme.dark ? "#2b2f36" : "#d5d9e0";
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    i++;
  }
  stage.dispose(); you.dispose(); them.dispose(); renderer.dispose();
  return out.toDataURL("image/png");
}

declare global { interface Window { lhSheet: typeof sheet; lhPoseIds: () => string[] } }
window.lhSheet = sheet;
window.lhPoseIds = () => Object.keys(POSES);

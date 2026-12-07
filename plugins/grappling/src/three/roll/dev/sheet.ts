/**
 * Dev-only contact sheet for the realistic Quaternius figures: loads the GLB, retargets arbitrary poses onto it
 * and draws a labeled grid. Bundled to /tmp by `sheet.mjs`, never part of the plugin build.
 * Exposes `window.lhRealSheet(ids, options)` and `window.lhRealOne(id, options)` (PNG data URLs).
 */
import * as THREE from "three";
import { applyView, fitView, viewFromHint, DEFAULT_AZ, DEFAULT_EL } from "../../camera.ts";
import { Stage, DARK_THEME, LIGHT_THEME } from "../../stage.ts";
import { disposeFighterModel, instantiateFighter, loadFighterModel, type Fighter, type FighterModel } from "../model.ts";
import { applyRetarget, buildRetargetModel, createSourceRig, retargetPose, type RetargetModel, type SourceRig } from "../retarget.ts";
import { POSES, resolvePose } from "../../../rpg/poses/index.ts";

interface SheetOptions {
  cols?: number; w?: number; h?: number; dark?: boolean; labels?: boolean;
  views?: Array<[number | undefined, number | undefined]>; az?: number; el?: number;
}
interface OneOptions { w?: number; h?: number; dark?: boolean; az?: number; el?: number; dist?: number; target?: [number, number, number]; label?: boolean }

interface Loaded { model: FighterModel; source: SourceRig; you: Fighter; them: Fighter; retargetYou: RetargetModel; retargetThem: RetargetModel }

let loadedPromise: Promise<Loaded> | null = null;

function load(): Promise<Loaded> {
  loadedPromise ??= (async () => {
    const model = await loadFighterModel("/assets/models/quaternius-fighter.glb");
    const source = createSourceRig();
    const you = instantiateFighter(model, "you");
    const them = instantiateFighter(model, "them");
    return { model, source, you, them, retargetYou: buildRetargetModel(you.model.scene, source), retargetThem: buildRetargetModel(them.model.scene, source) };
  })();
  return loadedPromise;
}

function posePoints(f: Fighter): THREE.Vector3[] {
  const points: THREE.Vector3[] = [];
  for (const bone of f.model.bones.values()) points.push(bone.getWorldPosition(new THREE.Vector3()));
  const head = f.model.bones.get("Head");
  if (head) points.push(head.localToWorld(new THREE.Vector3(0, 0.13, 0)));
  const foot = f.model.bones.get("foot_l");
  if (foot) points.push(foot.localToWorld(new THREE.Vector3(0, 0.02, 0.16)));
  return points;
}

function apply(l: Loaded, id: string): { camera?: { position: [number, number, number]; target: [number, number, number] } } {
  const r = resolvePose(id);
  const a = retargetPose(l.retargetYou, l.source, r.pose.you, 1);
  applyRetarget(l.retargetYou, a, l.you.group);
  const b = retargetPose(l.retargetThem, l.source, r.pose.them, 1);
  applyRetarget(l.retargetThem, b, l.them.group);
  l.you.group.updateMatrixWorld(true);
  l.them.group.updateMatrixWorld(true);
  return { camera: r.pose.camera };
}

function viewFor(l: Loaded, hint: { position: [number, number, number]; target: [number, number, number] } | undefined, az?: number, el?: number, aspect = 1, dist?: number, target?: [number, number, number]) {
  const points = [...posePoints(l.you), ...posePoints(l.them)];
  let useAz = az === undefined ? 35 * Math.PI / 180 : az * Math.PI / 180;
  let useEl = el === undefined ? 25 * Math.PI / 180 : el * Math.PI / 180;
  if (hint && az === undefined && el === undefined) {
    const h = viewFromHint(hint.position, hint.target);
    useAz = h.az; useEl = h.el;
  }
  const v = fitView(points, useAz, useEl, 35, aspect);
  v.dist = Math.min(9, v.dist * 1.22);
  if (target) v.target.set(...target);
  if (dist) v.dist = dist;
  return v;
}

function label(ctx: CanvasRenderingContext2D, id: string, x: number, y: number, dark: boolean) {
  ctx.font = "13px ui-monospace, Menlo, monospace";
  ctx.fillStyle = dark ? "#e5e7eb" : "#111827";
  ctx.fillText(id, x + 8, y + 18);
}

async function sheet(ids: string[], o: SheetOptions = {}): Promise<string> {
  const w = o.w ?? 320, h = o.h ?? 260, cols = o.cols ?? 6;
  const l = await load();
  const views = o.views ?? [[o.az, o.el]];
  const items = ids.flatMap(id => views.map(v => ({ id, v })));
  const rows = Math.ceil(items.length / cols);
  const theme = o.dark ? DARK_THEME : LIGHT_THEME;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const stage = new Stage(theme);
  stage.scene.add(l.you.group, l.them.group);
  const camera = new THREE.PerspectiveCamera(35, w / h, 0.05, 80);
  const out = document.createElement("canvas");
  out.width = cols * w; out.height = rows * h;
  const ctx = out.getContext("2d")!;
  ctx.fillStyle = theme.dark ? "#14161a" : "#f4f6f9";
  ctx.fillRect(0, 0, out.width, out.height);
  let i = 0;
  for (const { id, v } of items) {
    const { camera: hint } = apply(l, id);
    const view = viewFor(l, hint, v[0], v[1], w / h, undefined, undefined);
    applyView(camera, view);
    renderer.render(stage.scene, camera);
    const x = (i % cols) * w, y = Math.floor(i / cols) * h;
    ctx.drawImage(renderer.domElement, x, y);
    if (o.labels !== false) label(ctx, id, x, y, theme.dark);
    ctx.strokeStyle = theme.dark ? "#2b2f36" : "#d5d9e0";
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    i++;
  }
  l.you.group.removeFromParent();
  l.them.group.removeFromParent();
  stage.dispose(); renderer.dispose();
  return out.toDataURL("image/png");
}

async function one(id: string, o: OneOptions = {}): Promise<string> {
  const w = o.w ?? 640, h = o.h ?? 520;
  const l = await load();
  const theme = o.dark ? DARK_THEME : LIGHT_THEME;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const stage = new Stage(theme);
  stage.scene.add(l.you.group, l.them.group);
  const camera = new THREE.PerspectiveCamera(35, w / h, 0.05, 80);
  const { camera: hint } = apply(l, id);
  const view = viewFor(l, hint, o.az, o.el, w / h, o.dist, o.target);
  applyView(camera, view);
  renderer.render(stage.scene, camera);
  const out = document.createElement("canvas");
  out.width = w; out.height = h;
  const ctx = out.getContext("2d")!;
  ctx.fillStyle = theme.dark ? "#14161a" : "#f4f6f9";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(renderer.domElement, 0, 0);
  if (o.label !== false) label(ctx, id, 0, 0, theme.dark);
  l.you.group.removeFromParent();
  l.them.group.removeFromParent();
  stage.dispose(); renderer.dispose();
  return out.toDataURL("image/png");
}

declare global {
  interface Window {
    lhRealSheet: typeof sheet;
    lhRealOne: typeof one;
    lhRealPoseIds: () => string[];
    lhReady: Promise<Loaded>;
  }
}
window.lhRealSheet = sheet;
window.lhRealOne = one;
window.lhRealPoseIds = () => Object.keys(POSES);
window.lhReady = load();

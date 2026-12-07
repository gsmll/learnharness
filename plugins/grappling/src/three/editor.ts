/** Pointer-driven pose editing: pick a body part, drag it (swing / twist / CCD IK / move / lift / yaw), undo. */
import * as THREE from "three";
import type { FigurePose } from "../rpg/types.ts";
import type { JointName } from "../rpg/poses/rig.ts";
import type { Figure, FigureId, PartInfo, PartJoint } from "./figure.ts";
import { END_EFFECTORS, ccd, swing, tipWorld, twist } from "./ik.ts";
import { quaternionToRoot, readFigurePose } from "./skeleton.ts";

export interface FigureSnapshot { you: FigurePose; them: FigurePose }

export interface EditHost {
  figures: Record<FigureId, Figure>;
  camera: THREE.PerspectiveCamera;
  dom: HTMLElement;
  scene: THREE.Scene;
  requestRender(): void;
  /** Pose data changed: schedule the debounced `onPoseEdited`. */
  changed(): void;
  /** Called with the pre-drag snapshot when a drag really changed something. */
  pushUndo(before: FigureSnapshot): void;
  onSelect(sel: { figure: FigureId; joint: PartJoint } | null): void;
}

type Mode = "move" | "lift" | "yaw" | "turn" | "ik" | "swing" | "twist";

interface Drag {
  mode: Mode;
  figure: Figure;
  joint: PartJoint;
  before: FigureSnapshot;
  moved: boolean;
  plane: THREE.Plane;
  offset: THREE.Vector3;
  startAngle: number;
  startQuat: THREE.Quaternion;
  startX: number;
  startY: number;
  lastX: number;
}

const GROUND_Y = 0.0;

export class Editor {
  editable = false;
  selected: { figure: Figure; joint: PartJoint } | null = null;
  private readonly host: EditHost;
  private readonly ray = new THREE.Raycaster();
  private readonly ring: THREE.Mesh;
  private readonly handle: THREE.Mesh;
  private readonly ringGroup = new THREE.Group();
  private readonly gpu: { dispose(): void }[] = [];
  private drag: Drag | null = null;
  private hover: { figure: Figure; joint: PartJoint } | null = null;

  constructor(host: EditHost) {
    this.host = host;
    const torus = new THREE.TorusGeometry(0.52, 0.01, 8, 72);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x9aa4b2, transparent: true, opacity: 0.55, depthWrite: false });
    this.ring = new THREE.Mesh(torus, ringMat);
    this.ring.rotation.x = Math.PI / 2;
    const knob = new THREE.SphereGeometry(0.045, 16, 12);
    const knobMat = new THREE.MeshBasicMaterial({ color: 0xf5c518, depthTest: false, transparent: true });
    this.handle = new THREE.Mesh(knob, knobMat);
    this.handle.renderOrder = 10;
    this.handle.userData.handle = true;
    this.ringGroup.add(this.ring, this.handle);
    this.ringGroup.visible = false;
    host.scene.add(this.ringGroup);
    this.gpu.push(torus, ringMat, knob, knobMat);
  }

  setEditable(on: boolean): void {
    this.editable = on;
    if (!on) this.select(null);
    this.host.dom.style.cursor = "";
    this.host.requestRender();
  }

  select(sel: { figure: Figure; joint: PartJoint } | null): void {
    if (this.selected) this.selected.figure.setSelected(null);
    this.selected = sel;
    sel?.figure.setSelected(sel.joint);
    this.syncRing();
    this.host.onSelect(sel ? { figure: sel.figure.id, joint: sel.joint } : null);
    this.host.requestRender();
  }

  /** Keep the yaw ring under the selected figure's pelvis, handle at its heading. */
  syncRing(): void {
    const sel = this.selected;
    this.ringGroup.visible = this.editable && !!sel;
    if (!sel) return;
    const root = sel.figure.skeleton.root;
    this.ringGroup.position.set(root.position.x, GROUND_Y + 0.012, root.position.z);
    const yaw = quaternionToRoot(root.quaternion)[1] * Math.PI / 180;
    this.handle.position.set(Math.sin(yaw) * 0.52, 0, Math.cos(yaw) * 0.52);
  }

  private setRay(e: PointerEvent): void {
    const r = this.host.dom.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.host.camera);
  }

  private pick(e: PointerEvent): { figure: Figure; joint: PartJoint; handle: boolean; point: THREE.Vector3 } | null {
    this.host.scene.updateMatrixWorld(true);
    this.setRay(e);
    const targets: THREE.Object3D[] = [...this.host.figures.you.meshes, ...this.host.figures.them.meshes];
    if (this.ringGroup.visible) targets.push(this.handle);
    const hit = this.ray.intersectObjects(targets, false)[0];
    if (!hit) return null;
    if (hit.object.userData.handle) return { figure: this.selected!.figure, joint: "pelvis", handle: true, point: hit.point };
    const part = hit.object.userData.part as PartInfo;
    return { figure: this.host.figures[part.figure], joint: part.joint, handle: false, point: hit.point };
  }

  private snapshot(): FigureSnapshot {
    return { you: readFigurePose(this.host.figures.you.skeleton), them: readFigurePose(this.host.figures.them.skeleton) };
  }

  private intersect(plane: THREE.Plane): THREE.Vector3 | null {
    return this.ray.ray.intersectPlane(plane, new THREE.Vector3());
  }

  /** Returns true when the gesture was taken (otherwise the caller orbits the camera). */
  pointerDown(e: PointerEvent): boolean {
    if (!this.editable || e.button !== 0) return false;
    const hit = this.pick(e);
    if (!hit) {
      if (this.selected) this.select(null);
      return false;
    }
    this.select({ figure: hit.figure, joint: hit.joint });
    const fig = hit.figure;
    const cam = this.host.camera.getWorldDirection(new THREE.Vector3());
    let mode: Mode;
    let anchor = hit.point.clone();
    if (hit.handle) mode = "yaw";
    else if (hit.joint === "pelvis") mode = e.altKey ? "turn" : e.shiftKey ? "lift" : "move";
    else if (END_EFFECTORS[hit.joint] && !e.shiftKey) mode = "ik";
    else mode = e.shiftKey ? "twist" : "swing";
    fig.skeleton.root.updateMatrixWorld(true);
    const rootPos = fig.skeleton.root.getWorldPosition(new THREE.Vector3());
    let plane: THREE.Plane;
    if (mode === "move") plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -hit.point.y);
    else if (mode === "lift") plane = new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(cam.x, 0, cam.z).normalize().negate(), hit.point);
    else if (mode === "yaw") plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -GROUND_Y);
    else {
      if (mode === "ik") anchor = fig.skeleton.joints[hit.joint as JointName].getWorldPosition(new THREE.Vector3());
      else if (mode === "swing") anchor = tipWorld(fig, hit.joint as JointName);
      plane = new THREE.Plane().setFromNormalAndCoplanarPoint(cam.clone().negate(), anchor);
    }
    this.setRay(e);
    const p0 = this.intersect(plane) ?? anchor.clone();
    const startAngle = Math.atan2(p0.x - rootPos.x, p0.z - rootPos.z);
    this.drag = {
      mode, figure: fig, joint: hit.joint, before: this.snapshot(), moved: false, plane,
      offset: mode === "move" || mode === "lift" ? rootPos.clone().sub(p0) : anchor.clone().sub(p0),
      startAngle, startQuat: fig.skeleton.root.quaternion.clone(), startX: e.clientX, startY: e.clientY, lastX: e.clientX,
    };
    this.host.dom.setPointerCapture(e.pointerId);
    this.host.dom.style.cursor = "grabbing";
    return true;
  }

  pointerMove(e: PointerEvent): void {
    const d = this.drag;
    if (!d) { this.updateHover(e); return; }
    this.setRay(e);
    const fig = d.figure;
    const root = fig.skeleton.root;
    let changed = false;
    const p = d.mode === "turn" || d.mode === "twist" ? null : this.intersect(d.plane);
    switch (d.mode) {
      case "move":
        if (p) { root.position.x = p.x + d.offset.x; root.position.z = p.z + d.offset.z; changed = true; }
        break;
      case "lift":
        if (p) { root.position.y = Math.max(0.08, p.y + d.offset.y); changed = true; }
        break;
      case "yaw":
        if (p) {
          const a = Math.atan2(p.x - root.position.x, p.z - root.position.z);
          root.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a - d.startAngle).multiply(d.startQuat));
          changed = true;
        }
        break;
      case "turn": {
        const dx = (e.clientX - d.startX) * 0.01, dy = (e.clientY - d.startY) * 0.01;
        const right = new THREE.Vector3().setFromMatrixColumn(this.host.camera.matrixWorld, 0);
        right.y = 0;
        right.normalize();
        root.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), dx).multiply(new THREE.Quaternion().setFromAxisAngle(right, dy)).multiply(d.startQuat));
        changed = true;
        break;
      }
      case "ik":
        if (p) { ccd(fig, d.joint as JointName, p.add(d.offset)); changed = true; }
        break;
      case "swing":
        if (p) changed = swing(fig, d.joint as JointName, p.add(d.offset));
        break;
      case "twist":
        changed = twist(fig, d.joint as JointName, (e.clientX - d.lastX) * 0.012);
        d.lastX = e.clientX;
        break;
    }
    if (changed) {
      d.moved = true;
      root.updateMatrixWorld(true);
      this.syncRing();
      this.host.changed();
      this.host.requestRender();
    }
  }

  pointerUp(e: PointerEvent): void {
    const d = this.drag;
    if (!d) return;
    this.drag = null;
    if (this.host.dom.hasPointerCapture(e.pointerId)) this.host.dom.releasePointerCapture(e.pointerId);
    this.host.dom.style.cursor = "";
    if (d.moved) this.host.pushUndo(d.before);
  }

  cancelDrag(): void { this.drag = null; }

  get dragging(): boolean { return this.drag !== null; }

  private updateHover(e: PointerEvent): void {
    if (!this.editable) return;
    const hit = this.pick(e);
    const next = hit && !hit.handle ? { figure: hit.figure, joint: hit.joint } : null;
    if (next?.figure === this.hover?.figure && next?.joint === this.hover?.joint) return;
    this.hover?.figure.setHovered(null);
    this.hover = next;
    next?.figure.setHovered(next.joint);
    this.host.dom.style.cursor = hit ? "grab" : "";
    this.host.requestRender();
  }

  dispose(): void {
    this.hover?.figure.setHovered(null);
    this.selected?.figure.setSelected(null);
    this.ringGroup.removeFromParent();
    for (const g of this.gpu) g.dispose();
    this.gpu.length = 0;
    this.drag = null;
  }
}

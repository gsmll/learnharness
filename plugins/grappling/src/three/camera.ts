/** Orbit camera state (target, azimuth, elevation, distance) and pose framing. Pure three.js math. */
import * as THREE from "three";

const D2R = Math.PI / 180;

export interface ViewState { target: THREE.Vector3; az: number; el: number; dist: number }

export const DEFAULT_AZ = 90 * D2R;
export const DEFAULT_EL = 18 * D2R;
export const MIN_DIST = 0.8;
export const MAX_DIST = 9;
export const MAX_EL = 86 * D2R;
export const MIN_EL = -10 * D2R;

export function cloneView(v: ViewState): ViewState { return { target: v.target.clone(), az: v.az, el: v.el, dist: v.dist }; }

export function applyView(camera: THREE.PerspectiveCamera, v: ViewState): void {
  const ce = Math.cos(v.el);
  camera.position.set(v.target.x + v.dist * Math.sin(v.az) * ce, v.target.y + v.dist * Math.sin(v.el), v.target.z + v.dist * Math.cos(v.az) * ce);
  camera.lookAt(v.target);
  camera.updateMatrixWorld(true);
}

/** Convert an absolute camera hint to orbit parameters. */
export function viewFromHint(position: [number, number, number], target: [number, number, number]): ViewState {
  const t = new THREE.Vector3(...target);
  const d = new THREE.Vector3(...position).sub(t);
  const dist = Math.max(MIN_DIST, d.length());
  return { target: t, dist, az: Math.atan2(d.x, d.z), el: Math.asin(THREE.MathUtils.clamp(d.y / dist, -1, 1)) };
}

/** Shortest-way interpolation of two views for camera moves. */
export function lerpView(a: ViewState, b: ViewState, t: number, out: ViewState): ViewState {
  let da = b.az - a.az;
  da = ((da + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
  out.target.copy(a.target).lerp(b.target, t);
  out.az = a.az + da * t;
  out.el = a.el + (b.el - a.el) * t;
  out.dist = a.dist + (b.dist - a.dist) * t;
  return out;
}

/**
 * Pick the target and distance that keep all points inside the frame for a given direction.
 * `fovY` degrees, `aspect` = width / height.
 */
export function fitView(points: THREE.Vector3[], az: number, el: number, fovY: number, aspect: number): ViewState {
  const box = new THREE.Box3().setFromPoints(points);
  const target = box.getCenter(new THREE.Vector3());
  target.y = Math.max(0.12, target.y);
  const tanV = Math.tan(fovY * D2R / 2) * 0.82;
  const tanH = tanV * aspect;
  const ce = Math.cos(el);
  const back = new THREE.Vector3(Math.sin(az) * ce, Math.sin(el), Math.cos(az) * ce);
  const forward = back.clone().negate();
  const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
  const up = new THREE.Vector3().crossVectors(right, forward).normalize();
  let dist = MIN_DIST;
  const rel = new THREE.Vector3();
  for (const p of points) {
    rel.copy(p).sub(target);
    const zf = rel.dot(forward);
    dist = Math.max(dist, Math.abs(rel.dot(right)) / tanH - zf, Math.abs(rel.dot(up)) / tanV - zf);
  }
  return { target, az, el, dist: Math.min(MAX_DIST, dist) };
}

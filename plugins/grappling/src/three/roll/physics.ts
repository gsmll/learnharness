/**
 * Active ragdoll physics (Rapier 3D, WASM) for one athlete.
 *
 * One dynamic body per body segment, a capsule/cuboid collider sized from the skeleton, spherical joints at the
 * anatomical joints, and force-based PD motors that track the retargeted bone orientations. A soft pelvis position
 * spring plus gravity compensation keeps the figure from collapsing; gravity, the mat and the opponent are real.
 * The two athletes collide (self-collisions within one athlete are disabled), so grips and pressure transmit through
 * the physics contacts rather than being faked.
 *
 * The module is imported lazily by the roll runtime. If the WASM cannot start, `createRagdoll` resolves null and
 * the scene falls back to a kinematic tween.
 */
import * as THREE from "three";
import type * as RAPIER from "@dimforge/rapier3d-compat";
import { SEGMENTS, type SegmentKey } from "./segments.ts";

export interface BonePose {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
}

export type PhysicsTargets = Map<SegmentKey, BonePose>;

/** One external force on one ragdoll, already resolved to a segment and a world point. */
export interface BodyForce {
  segment: SegmentKey;
  point: THREE.Vector3;
  force: THREE.Vector3;
  torque?: THREE.Vector3;
  envelope: number;
}

export interface RagdollOptions {
  side: "you" | "them";
  totalKg: number;
  scale: number;
  targets: PhysicsTargets;
}

export interface Ragdoll {
  readonly kind: "rapier";
  /** Physics-driven bone poses after the last step. */
  snapshot(): PhysicsTargets;
  /** Drive toward new targets and apply authored forces for `dt` seconds. */
  drive(targets: PhysicsTargets, forces: readonly BodyForce[], dt: number): void;
  /** Snap the ragdoll to a pose (no animation) and rebuild joint anchors. */
  teleport(targets: PhysicsTargets): void;
  /** Idempotent; frees the Rapier world and every body/joint/collider it owns. */
  dispose(): void;
  /** Test seam: number of rigid bodies and joints. */
  counts(): { bodies: number; joints: number };
}

interface BodyEntry {
  key: SegmentKey;
  body: RAPIER.RigidBody;
  length: number;
  radius: number;
  mass: number;
  targetQuat: THREE.Quaternion;
  targetCenter: THREE.Vector3;
}

interface JointEntry {
  parent: SegmentKey;
  child: SegmentKey;
  joint: RAPIER.ImpulseJoint;
}

const FIXED_DT = 1 / 120;
const MAX_SUBSTEPS = 6;
const GRAVITY = 9.81;

/**
 * The compat build's `init()` must run exactly once. Two ragdolls are created together, and a second init while the
 * first world is alive resets the WASM heap (bodies from different worlds then alias each other). Memoize it.
 */
let rapierModule: Promise<typeof import("@dimforge/rapier3d-compat")> | null = null;
function loadRapier(): Promise<typeof import("@dimforge/rapier3d-compat")> {
  rapierModule ??= (async () => {
    // Lazy by design: Rapier's compat build inlines ~1 MB of WASM base64, so it must not be in the initial chunk and
    // may be unavailable in restricted environments. A static import would defeat both properties.
    const mod = await import("@dimforge/rapier3d-compat");
    await mod.init();
    return mod;
  })();
  return rapierModule;
}

export async function createRagdoll(options: RagdollOptions): Promise<Ragdoll | null> {
  let RAPIER: typeof import("@dimforge/rapier3d-compat");
  try {
    RAPIER = await loadRapier();
  } catch (error) {
    console.warn("[grappling] Rapier failed to start; falling back to a kinematic roll scene", error);
    return null;
  }
  try {
    return buildRagdoll(RAPIER, options);
  } catch (error) {
    console.warn("[grappling] Could not build the ragdoll; falling back to a kinematic roll scene", error);
    return null;
  }
}

/** Membership bits: each athlete collides with the mat and the other athlete, never with itself. */
const GROUP_GROUND = 0x0001;
const GROUP_YOU = 0x0002;
const GROUP_THEM = 0x0004;

function buildRagdoll(RAPIER: typeof import("@dimforge/rapier3d-compat"), options: RagdollOptions): Ragdoll {
  const world = new RAPIER.World({ x: 0, y: -GRAVITY, z: 0 });
  world.integrationParameters.dt = FIXED_DT;
  world.integrationParameters.numSolverIterations = 8;
  world.integrationParameters.numAdditionalFrictionIterations = 6;
  world.integrationParameters.allowedLinearError = 0.002;

  const membership = options.side === "you" ? GROUP_YOU : GROUP_THEM;
  const collideWith = GROUP_GROUND | (options.side === "you" ? GROUP_THEM : GROUP_YOU);
  const groups = (membership << 16) | collideWith;
  const scale = options.scale;
  const totalKg = Math.max(30, options.totalKg);

  // The mat. A big static slab with high friction so posts and hips bite.
  const groundBody = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, -0.05, 0));
  const groundCollider = RAPIER.ColliderDesc.cuboid(5, 0.05, 5).setFriction(1.0).setRestitution(0.0).setCollisionGroups((GROUP_GROUND << 16) | (GROUP_YOU | GROUP_THEM));
  world.createCollider(groundCollider, groundBody);

  const entries = new Map<SegmentKey, BodyEntry>();
  const bindRelative = new Map<SegmentKey, THREE.Vector3>();
  const lengths = new Map<SegmentKey, number>();

  // Segment lengths from the target pose: each body runs from its bone origin to its child joint.
  const childOf = new Map<SegmentKey, SegmentKey>();
  for (const def of SEGMENTS) {
    if (!def.parent) continue;
    if (!childOf.has(def.parent)) childOf.set(def.parent, def.key);
  }
  for (const def of SEGMENTS) {
    const own = options.targets.get(def.key);
    if (!own) continue;
    // Feet are balls centred at the ankle; a capsule along the foot bone would penetrate the mat.
    let length = (def.key === "foot_l" || def.key === "foot_r") ? 0 : def.length * scale;
    const child = childOf.get(def.key);
    if (child) {
      const target = options.targets.get(child);
      if (target) length = Math.max(0.05 * scale, own.position.distanceTo(target.position));
    }
    lengths.set(def.key, length);
  }

  for (const def of SEGMENTS) {
    const target = options.targets.get(def.key);
    if (!target) continue;
    const length = lengths.get(def.key) ?? def.length * scale;
    const radius = def.radius * scale;
    const mass = Math.max(0.05, totalKg * def.mass);
    const quat = target.quaternion.clone();
    const center = target.position.clone().add(new THREE.Vector3(0, length / 2, 0).applyQuaternion(quat));
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(center.x, center.y, center.z)
        .setRotation({ x: quat.x, y: quat.y, z: quat.z, w: quat.w })
        .setLinearDamping(2.5)
        .setAngularDamping(6.0)
        .setCanSleep(false)
        .setCcdEnabled(false),
    );
    let colliderDesc;
    const isFoot = def.key === "foot_l" || def.key === "foot_r";
    if (def.key === "pelvis" || def.key === "torso" || def.key === "chest") {
      colliderDesc = RAPIER.ColliderDesc.cuboid(radius * 1.05, Math.max(length / 2, radius * 0.8), radius * 0.72);
    } else if (def.key === "head") {
      colliderDesc = RAPIER.ColliderDesc.ball(radius);
    } else if (isFoot) {
      colliderDesc = RAPIER.ColliderDesc.ball(radius * 1.45);
    } else {
      const half = Math.max(0.005, length / 2 - radius);
      colliderDesc = RAPIER.ColliderDesc.capsule(half, radius);
    }
    colliderDesc.setMass(mass).setFriction(0.7).setRestitution(0.0).setCollisionGroups(groups);
    world.createCollider(colliderDesc, body);
    entries.set(def.key, { key: def.key, body, length, radius, mass, targetQuat: quat.clone(), targetCenter: center });
    bindRelative.set(def.key, new THREE.Vector3(0, length / 2, 0).applyQuaternion(quat));
  }

  // Joints: spherical, anchors at the child bone origin.
  const joints: JointEntry[] = [];
  for (const def of SEGMENTS) {
    if (!def.parent) continue;
    const parent = entries.get(def.parent);
    const child = entries.get(def.key);
    if (!parent || !child) continue;
    const childTarget = options.targets.get(def.key)!;
    const jointWorld = childTarget.position.clone();
    const a1 = localAnchor(parent, jointWorld);
    const a2 = localAnchor(child, jointWorld);
    const data = RAPIER.JointData.spherical({ x: a1.x, y: a1.y, z: a1.z }, { x: a2.x, y: a2.y, z: a2.z });
    const joint = world.createImpulseJoint(data, parent.body, child.body, true);
    joint.setContactsEnabled(false);
    joints.push({ parent: def.parent, child: def.key, joint });
  }

  let disposed = false;

  function localAnchor(entry: BodyEntry, worldPoint: THREE.Vector3): THREE.Vector3 {
    const q = entry.body.rotation();
    const t = entry.body.translation();
    const inv = new THREE.Quaternion(q.x, q.y, q.z, q.w).invert();
    return worldPoint.clone().sub(new THREE.Vector3(t.x, t.y, t.z)).applyQuaternion(inv);
  }

  function targetCenter(entry: BodyEntry, target: BonePose): THREE.Vector3 {
    return target.position.clone().add(new THREE.Vector3(0, entry.length / 2, 0).applyQuaternion(target.quaternion));
  }

  function teleport(targets: PhysicsTargets): void {
    for (const entry of entries.values()) {
      const target = targets.get(entry.key);
      if (!target) continue;
      const center = targetCenter(entry, target);
      entry.body.setTranslation({ x: center.x, y: center.y, z: center.z }, true);
      entry.body.setRotation({ x: target.quaternion.x, y: target.quaternion.y, z: target.quaternion.z, w: target.quaternion.w }, true);
      entry.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      entry.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      entry.targetQuat.copy(target.quaternion);
      entry.targetCenter.copy(center);
    }
    // Re-anchor every joint at the new pose.
    for (const j of joints) {
      const parent = entries.get(j.parent);
      const child = entries.get(j.child);
      const target = targets.get(j.child);
      if (!parent || !child || !target) continue;
      const a1 = localAnchor(parent, target.position);
      const a2 = localAnchor(child, target.position);
      j.joint.setAnchor1({ x: a1.x, y: a1.y, z: a1.z });
      j.joint.setAnchor2({ x: a2.x, y: a2.y, z: a2.z });
    }
  }

  function setTargets(targets: PhysicsTargets): void {
    for (const entry of entries.values()) {
      const target = targets.get(entry.key);
      if (!target) continue;
      entry.targetQuat.copy(target.quaternion);
      entry.targetCenter.copy(targetCenter(entry, target));
    }
  }

  const _err = new THREE.Quaternion();
  const _target = new THREE.Quaternion();
  const _current = new THREE.Quaternion();
  const _axis = new THREE.Vector3();
  const _torque = new THREE.Vector3();
  const _force = new THREE.Vector3();
  const _pos = new THREE.Vector3();
  const _vel = new THREE.Vector3();

  function applyPoseMotors(): void {
    for (const entry of entries.values()) {
      const rot = entry.body.rotation();
      _current.set(rot.x, rot.y, rot.z, rot.w);
      _target.copy(entry.targetQuat);
      _err.copy(_target).multiply(_current.clone().invert());
      if (_err.w < 0) { _err.x *= -1; _err.y *= -1; _err.z *= -1; _err.w *= -1; }
      const sin = Math.hypot(_err.x, _err.y, _err.z);
      const angle = Math.atan2(sin, _err.w);
      if (sin > 1e-6) _axis.set(_err.x / sin, _err.y / sin, _err.z / sin);
      else _axis.set(0, 0, 0);
      const av = entry.body.angvel();
      // A standing pelvis gets a stiffer righting motor; on the mat a softer trunk lets contact settle the pose.
      const standingPelvis = entry.key === "pelvis" && entry.targetCenter.y > 0.7;
      const kp = (standingPelvis ? 26 : 9) * entry.mass + (standingPelvis ? 4 : 0.6);
      const kd = (standingPelvis ? 5 : 3.2) * Math.sqrt(entry.mass) + 0.5;
      _torque.copy(_axis).multiplyScalar(angle * kp).addScaledVector(new THREE.Vector3(av.x, av.y, av.z), -kd);
      const cap = (standingPelvis ? 22 : 9) * entry.mass + (standingPelvis ? 6 : 1);
      if (_torque.lengthSq() > cap * cap) _torque.setLength(cap);
      entry.body.addTorque({ x: _torque.x, y: _torque.y, z: _torque.z }, true);
    }
  }

  function applyPelvisSpring(): void {
    const pelvis = entries.get("pelvis");
    if (!pelvis) return;
    const t = pelvis.body.translation();
    _pos.set(t.x, t.y, t.z);
    const v = pelvis.body.linvel();
    _vel.set(v.x, v.y, v.z);
    // Overdamped root spring: a soft harness that keeps the active ragdoll on its feet without ringing.
    // Standing needs a firm harness; on the mat let gravity settle the trunk onto the ground and the other body.
    const grounded = pelvis.targetCenter.y < 0.7;
    _force.copy(pelvis.targetCenter).sub(_pos).multiplyScalar((grounded ? 130 : 360) * pelvis.mass);
    _force.addScaledVector(_vel, -(grounded ? 26 : 46) * pelvis.mass);
    if (!grounded) _force.y += pelvis.mass * GRAVITY;
    const cap = totalKg * 9;
    if (_force.lengthSq() > cap * cap) _force.setLength(cap);
    pelvis.body.addForce({ x: _force.x, y: _force.y, z: _force.z }, true);
  }

  /** Soft anatomical limits: the elbows and knees cannot fold through themselves or hyperextend far. */
  const _qParent = new THREE.Quaternion();
  const _qChild = new THREE.Quaternion();
  const _dirParent = new THREE.Vector3();
  const _dirChild = new THREE.Vector3();
  const _cross = new THREE.Vector3();
  function applyJointLimits(): void {
    for (const j of joints) {
      const parent = entries.get(j.parent);
      const child = entries.get(j.child);
      if (!parent || !child) continue;
      const hinge = (j.child === "forearm_l" || j.child === "forearm_r" || j.child === "shin_l" || j.child === "shin_r");
      if (!hinge) continue;
      const pr = parent.body.rotation();
      const cr = child.body.rotation();
      _qParent.set(pr.x, pr.y, pr.z, pr.w);
      _qChild.set(cr.x, cr.y, cr.z, cr.w);
      _dirParent.set(0, 1, 0).applyQuaternion(_qParent);
      _dirChild.set(0, 1, 0).applyQuaternion(_qChild);
      _cross.crossVectors(_dirParent, _dirChild);
      const sin = _cross.length();
      const cos = THREE.MathUtils.clamp(_dirParent.dot(_dirChild), -1, 1);
      const angle = Math.atan2(sin, cos);
      // Beyond ~165° the joint is folding back on itself: push it apart with a modest torque.
      if (angle > 2.88 && sin > 1e-5) {
        _cross.normalize();
        const strength = Math.min(14, (angle - 2.88) * 40) * (child.mass + 1);
        child.body.addTorque({ x: _cross.x * strength, y: _cross.y * strength, z: _cross.z * strength }, true);
        parent.body.addTorque({ x: -_cross.x * strength, y: -_cross.y * strength, z: -_cross.z * strength }, true);
      }
    }
  }

  function applyForces(forces: readonly BodyForce[]): void {
    for (const f of forces) {
      const env = f.envelope;
      if (env <= 0) continue;
      const body = entries.get(f.segment);
      if (!body) continue;
      body.body.addForceAtPoint(
        { x: f.force.x * env, y: f.force.y * env, z: f.force.z * env },
        { x: f.point.x, y: f.point.y, z: f.point.z },
        true,
      );
      if (f.torque && f.torque.lengthSq() > 1e-8) {
        body.body.addTorque({ x: f.torque.x * env, y: f.torque.y * env, z: f.torque.z * env }, true);
      }
    }
  }

  function clampVelocities(): void {
    for (const entry of entries.values()) {
      const v = entry.body.linvel();
      const speed = Math.hypot(v.x, v.y, v.z);
      if (speed > 6) entry.body.setLinvel({ x: (v.x / speed) * 6, y: (v.y / speed) * 6, z: (v.z / speed) * 6 }, false);
      const a = entry.body.angvel();
      const spin = Math.hypot(a.x, a.y, a.z);
      if (spin > 20) entry.body.setAngvel({ x: (a.x / spin) * 20, y: (a.y / spin) * 20, z: (a.z / spin) * 20 }, false);
    }
  }

  function snapshot(): PhysicsTargets {
    const out: PhysicsTargets = new Map();
    for (const entry of entries.values()) {
      const t = entry.body.translation();
      const r = entry.body.rotation();
      const q = new THREE.Quaternion(r.x, r.y, r.z, r.w);
      const center = new THREE.Vector3(t.x, t.y, t.z);
      const bonePos = center.clone().addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(q), -entry.length / 2);
      out.set(entry.key, { position: bonePos, quaternion: q });
    }
    return out;
  }

  function drive(targets: PhysicsTargets, forces: readonly BodyForce[], dt: number): void {
    if (disposed) return;
    setTargets(targets);
    const steps = Math.max(1, Math.min(MAX_SUBSTEPS, Math.round(dt / FIXED_DT)));
    for (let i = 0; i < steps; i++) {
      applyPoseMotors();
      applyPelvisSpring();
      applyJointLimits();
      applyForces(forces);
      world.step();
      clampVelocities();
    }
  }

  function dispose(): void {
    if (disposed) return;
    disposed = true;
    for (const j of joints) world.removeImpulseJoint(j.joint, false);
    joints.length = 0;
    for (const entry of entries.values()) world.removeRigidBody(entry.body);
    entries.clear();
    world.free();
  }

  return {
    kind: "rapier",
    snapshot,
    drive,
    teleport,
    dispose,
    counts: () => ({ bodies: entries.size, joints: joints.length }),
  };
}

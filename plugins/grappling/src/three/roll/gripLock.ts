/**
 * Runtime contact locking for beat transitions: while a beat moves between poses that keep the same named contact
 * (a grip, a hook, a seatbelt), slide the moving figure so the contact does not drift apart. Poses are data-rig
 * values; the evaluator is the same anchor semantics used by the authoring contacts, without the Node-only real rig.
 */
import * as THREE from "three";
import type { Pose, FigurePose } from "../../rpg/types.ts";
import { JOINT_NAMES, type JointName, type Vec3 } from "../../rpg/poses/rig.ts";
import { positionCandidates } from "../../rpg/poses/resolve.ts";
import { contactsForPosition, type Contact, type ContactAnchor, type ContactJoint } from "../../rpg/poses/contacts.ts";
import { applyFigurePose, createSkeleton, jointPoint, type Skeleton } from "../skeleton.ts";

const TIP: Record<Exclude<ContactJoint, "pelvis">, { joint?: JointName; local?: Vec3 }> = {
  torso: { joint: "chest" }, chest: { joint: "neck" }, neck: { joint: "head" }, head: { local: [0, 0.12, 0] },
  l_arm: { joint: "l_elbow" }, l_elbow: { joint: "l_wrist" }, l_wrist: { local: [0, -0.12, 0] },
  r_arm: { joint: "r_elbow" }, r_elbow: { joint: "r_wrist" }, r_wrist: { local: [0, -0.12, 0] },
  l_leg: { joint: "l_knee" }, l_knee: { joint: "l_ankle" }, l_ankle: { local: [0, 0, 0.16] },
  r_leg: { joint: "r_knee" }, r_knee: { joint: "r_ankle" }, r_ankle: { local: [0, 0, 0.16] },
};

const skeleton = { you: createSkeleton(), them: createSkeleton() };

function anchorPoint(sk: Skeleton, anchor: ContactAnchor): THREE.Vector3 {
  const point = anchor.joint === "pelvis"
    ? jointPoint(sk, "pelvis")
    : (() => {
      const origin = jointPoint(sk, anchor.joint);
      const spec = TIP[anchor.joint];
      const tip = spec.joint ? jointPoint(sk, spec.joint) : jointPoint(sk, anchor.joint, spec.local ?? [0, 0, 0]);
      return origin.clone().addScaledVector(tip.clone().sub(origin), anchor.along ?? 0);
    })();
  return point.add(new THREE.Vector3(...(anchor.offset ?? [0, 0, 0])).applyQuaternion(sk.root.getWorldQuaternion(new THREE.Quaternion())));
}

/** Contacts shared by both resolved pose ids (same name), i.e. grips the beat should keep attached. */
export function sharedContacts(fromId: string, toId: string): Contact[] {
  const from = contactsForPoseId(fromId);
  const to = new Map(contactsForPoseId(toId).map(contact => [contact.id, contact]));
  return from.filter(contact => to.has(contact.id));
}

function contactsForPoseId(id: string): Contact[] {
  for (const candidate of positionCandidates(id)) {
    const contacts = contactsForPosition(candidate);
    if (contacts.length) return contacts;
  }
  return [];
}

/** Pull the moving figure back onto a shared contact. Returns the adjusted pose; the input is untouched. */
export function lockGrips(pose: Pose, contacts: readonly Contact[]): Pose {
  if (!contacts.length) return pose;
  applyFigurePose(skeleton.you, pose.you);
  applyFigurePose(skeleton.them, pose.them);
  const shifts: Record<"you" | "them", THREE.Vector3> = { you: new THREE.Vector3(), them: new THREE.Vector3() };
  const counts: Record<"you" | "them", number> = { you: 0, them: 0 };
  for (const contact of contacts) {
    const pad = contact.pad ?? 0.1;
    const a = anchorPoint(skeleton[contact.a.fig], contact.a);
    const b = anchorPoint(skeleton[contact.b.fig], contact.b);
    const delta = b.clone().sub(a);
    const distance = delta.length();
    if (distance <= pad + 0.02) continue;
    const correction = delta.normalize().multiplyScalar((distance - pad) * 0.65);
    if (contact.move !== "b") { shifts[contact.a.fig].add(correction); counts[contact.a.fig]++; }
    if (contact.move !== "a") { shifts[contact.b.fig].sub(correction); counts[contact.b.fig]++; }
  }
  const adjust = (figure: FigurePose, side: "you" | "them"): FigurePose => {
    const count = counts[side];
    if (!count) return figure;
    const shift = shifts[side].divideScalar(count);
    return { ...figure, position: [figure.position[0] + shift.x, Math.max(0.05, figure.position[1] + shift.y), figure.position[2] + shift.z] };
  };
  return { ...pose, you: adjust(pose.you, "you"), them: adjust(pose.them, "them") };
}

/** Surface gaps for a set of contacts on the data rig, used by the beat/grip test. */
export function contactGaps(pose: Pose, contacts: readonly Contact[]): number[] {
  applyFigurePose(skeleton.you, pose.you);
  applyFigurePose(skeleton.them, pose.them);
  return contacts.map(contact => {
    const a = anchorPoint(skeleton[contact.a.fig], contact.a);
    const b = anchorPoint(skeleton[contact.b.fig], contact.b);
    return Math.max(0, a.distanceTo(b) - (contact.pad ?? 0.1));
  });
}

/** Keep only the joint data the retarget needs (used by tests). */
export function contactJointNames(contact: Contact): JointName[] {
  const names: JointName[] = [];
  for (const anchor of [contact.a, contact.b]) if (anchor.joint !== "pelvis" && JOINT_NAMES.includes(anchor.joint)) names.push(anchor.joint);
  return names;
}

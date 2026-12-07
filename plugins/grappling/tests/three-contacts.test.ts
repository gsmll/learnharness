import { test } from "node:test";
import assert from "node:assert/strict";
import { POSITION_POSES } from "../src/rpg/poses/index.ts";
import { HUB_CONTACTS, contactsForPosition } from "../src/rpg/poses/contacts.ts";
import { createRealPair, applyRealPose, proxySpheres } from "../src/rpg/poses/author/realRig.ts";
import { measureContacts } from "../src/rpg/poses/author/contactSolve.ts";
import { contactGaps, lockGrips, sharedContacts } from "../src/three/roll/gripLock.ts";

const pair = createRealPair();
const positionContacts = Object.keys(POSITION_POSES).map(id => [id, contactsForPosition(id)] as const);

test("every position hub declares named contacts, and every contact is well-formed", () => {
  for (const [hub, contacts] of Object.entries(HUB_CONTACTS)) {
    assert.ok(contacts.length > 0, `${hub} has no contacts`);
    for (const contact of contacts) {
      assert.match(contact.id, /^[a-z-]+\.[a-z-]+/i, `${hub}: contact id ${contact.id}`);
      assert.ok(contact.tol > 0 && contact.tol <= 0.05, `${contact.id}: tolerance ${contact.tol}`);
      assert.ok((contact.pad ?? 0) >= 0 && (contact.pad ?? 0) <= 0.25, `${contact.id}: pad ${contact.pad}`);
    }
  }
  for (const [id, contacts] of positionContacts) {
    const names = new Set<string>();
    for (const contact of contacts) {
      assert.ok(!names.has(contact.id), `${id}: duplicate contact ${contact.id}`);
      names.add(contact.id);
      assert.ok(contact.a.fig === "you" || contact.a.fig === "them");
      assert.ok(contact.b.fig === "you" || contact.b.fig === "them");
    }
  }
});

test("every authored contact is within 5 cm surface gap on the realistic GLB skeleton", () => {
  for (const [id, contacts] of positionContacts) {
    if (!contacts.length) continue;
    const pose = POSITION_POSES[id]!;
    const distances = measureContacts(pair, pose, contacts);
    for (const d of distances) assert.ok(d.distance <= d.tol + 1e-6, `${id}: ${d.id} is ${(d.distance * 100).toFixed(1)} cm (tol ${(d.tol * 100).toFixed(0)} cm)`);
  }
});

test("sphere proxies show no gross interpenetration on the realistic rig", () => {
  for (const [id, pose] of Object.entries(POSITION_POSES)) {
    applyRealPose(pair, pair.you, pose.you);
    applyRealPose(pair, pair.them, pose.them);
    const a = proxySpheres(pair.you), b = proxySpheres(pair.them);
    for (const s of a) for (const t of b) {
      const small = s.radius < t.radius ? s : t;
      const big = s.radius < t.radius ? t : s;
      const depth = big.radius - (small.center.distanceTo(big.center) + small.radius * 0.5);
      assert.ok(depth <= 0.08, `${id}: ${small.bone} is ${(depth * 100).toFixed(1)} cm inside ${big.bone}`);
    }
  }
});

test("a beat that keeps a grip locks the contact instead of letting it drift", () => {
  const grips = sharedContacts("mount.top", "mount.high.top");
  assert.ok(grips.length > 0, "mount → high mount should keep its hip/knee contacts");
  const from = POSITION_POSES["mount.top"]!;
  const to = POSITION_POSES["mount.high.top"]!;
  const drift = { ...from, you: { ...from.you, position: [from.you.position[0] + 0.25, from.you.position[1], from.you.position[2]] as [number, number, number] } };
  const before = contactGaps(drift, grips).reduce((sum, gap) => sum + gap, 0);
  const locked = lockGrips(drift, grips);
  const after = contactGaps(locked, grips).reduce((sum, gap) => sum + gap, 0);
  assert.ok(after < before, `grip gap ${before.toFixed(3)} → ${after.toFixed(3)}`);
  assert.notDeepEqual(locked.you.position, drift.you.position);
});

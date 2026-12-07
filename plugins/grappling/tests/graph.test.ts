import { test } from "node:test";
import assert from "node:assert/strict";
import { availability, describeSubgraph, indexGraph, searchNodes, subgraph } from "../src/graph.ts";
import { mergeGraph } from "../src/merged.ts";
import { DEFAULT_SETTINGS } from "../src/types.ts";

const ix = indexGraph(mergeGraph(undefined));
const white = { ruleset: "ibjjf-white", gi: "nogi" } as const;
const adcc = { ruleset: "adcc", gi: "nogi" } as const;

test("ruleset legality gates leg locks, cranks and slams (reviewed seed, src/seed/REVIEW.md)", () => {
  const subOnly = { ruleset: "sub-only", gi: "nogi" } as const;
  const heelHook = ix.node.get("s.inside-heel-hook")!;
  assert.equal(availability(ix, heelHook, white), "blocked");
  assert.equal(availability(ix, heelHook, adcc), "ok");
  assert.equal(availability(ix, heelHook, subOnly), "blocked", "heel hooks are illegal in the beginner open-mat reading");
  // Straight ankle lock: illegal for IBJJF white belts from 2027-01-01 (encoded as illegal, with a note); legal in ADCC and open mat.
  assert.equal(availability(ix, ix.node.get("s.straight-ankle")!, white), "blocked");
  assert.equal(availability(ix, ix.node.get("s.straight-ankle")!, adcc), "ok");
  assert.equal(availability(ix, ix.node.get("s.straight-ankle")!, subOnly), "ok");
  assert.equal(availability(ix, ix.node.get("s.kneebar")!, white), "blocked");
  assert.equal(availability(ix, ix.node.get("s.twister")!, white), "blocked");
  assert.equal(availability(ix, ix.node.get("s.twister")!, adcc), "ok");
  const slam = ix.edge.get("t.closed-slam")!;
  assert.equal(availability(ix, slam, white), "blocked");
  assert.equal(availability(ix, slam, adcc), "blocked", "slams are legal in ADCC only while locked in a submission");
  assert.equal(availability(ix, slam, subOnly), "blocked");
});

test("edges into an illegal submission inherit its legality", () => {
  assert.equal(availability(ix, ix.edge.get("t.saddle-ihh")!, white), "blocked");
  assert.equal(availability(ix, ix.edge.get("d.saddle-turns-out")!, white), "blocked");
  assert.equal(availability(ix, ix.edge.get("t.saddle-ihh")!, adcc), "ok");
  assert.equal(availability(ix, ix.edge.get("t.fh-guillotine")!, white), "ok");
});

test("gi-only techniques are blocked in no-gi and allowed in gi", () => {
  const bowAndArrow = ix.node.get("s.bow-and-arrow")!;
  assert.equal(availability(ix, bowAndArrow, { ruleset: "adcc", gi: "nogi" }), "blocked");
  assert.equal(availability(ix, bowAndArrow, { ruleset: "adcc", gi: "gi" }), "ok");
  assert.equal(DEFAULT_SETTINGS.gi, "nogi");
});

test("subgraph includes neighbours, principles and dilemma edges", () => {
  const sg = subgraph(ix, "s.arm-triangle-mount", 1);
  const ids = new Set(sg.nodes.map(n => n.id));
  assert.ok(ids.has("back.hooks.top"));
  assert.ok(ids.has("mount.top"));
  assert.ok([...ids].some(id => id.startsWith("p.")));
  assert.ok(sg.edges.some(e => e.kind === "dilemma" && e.to === "back.hooks.top"));
  assert.match(describeSubgraph(ix, sg), /opponent: defender frames the neck and turns away/);
});

test("search matches names and aliases", () => {
  assert.equal(searchNodes(ix, "brabo")[0]?.id, "s.darce");
  assert.equal(searchNodes(ix, "scarf")[0]?.kind, "position");
  assert.deepEqual(searchNodes(ix, ""), []);
});

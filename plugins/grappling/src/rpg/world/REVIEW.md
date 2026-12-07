# Situation-world review: standing and guards (2026-12-06)

Scope: every situation, option, blocked move and threat in `src/rpg/world/standing/**` and
`src/rpg/world/guards/**`, plus a full-world reachability check. The contract
(`src/rpg/types.ts`, `src/rpg/validate.ts`, both untouched) and `source: "seed"` are unchanged:
this is an AI desk review against published rules and instruction, **not** a coach's sign-off.

## Method

1. Read every entry in both regions (77 standing situations / 256 options / 134 blocked / 129 threats;
   110 guards situations / 310 options / 148 blocked / 100 threats after the edits). Checked steps against
   the stated grips, head position, hip direction and which hand/foot is where.
2. Replayed every outcome and threat as a learner-perspective transition: does the opponent action produce
   that next situation, and is the next situation written from the learner's side of the exchange?
3. Checked every `legality` object against the three columns encoded in `src/seed/subs.ts` (IBJJF white,
   ADCC, EBI-style sub-only), and every `blocked` reason for a real beginner mistake or rule.
4. Checked each threat's `tell` is something a learner can actually see, and that its `answers` are options
   from the same situation that address that action.
5. Added missing high-percentage options/threats, then ran `validateWorld(WORLD, SEED_GRAPH)` with no
   `allowDangling`. Sixteen guards situations were unreachable at the start; now none are.

## Sources

Legality (the same columns used by the seed graph):

- IBJJF Rules Book v6.1 (June 2024), art. 6.2.3 M illegal-moves table:
  https://www.ligabjj.com/ibjjfrules/2024JUN_IBJJF_Rules_EN.pdf (linked from https://ibjjf.com/books-videos/)
- IBJJF 2027 rules update (jumping guard severe foul for white belts from 2027-01-01):
  https://ibjjf.com/rule-changes-2027 and https://ibjjf.com/news/official-ibjjf-rules-update
- ADCC 2026 rulebook: https://adcc-official.com/pages/adcc-rules and
  https://cdn.shopify.com/s/files/1/0679/7950/9959/files/ADCC_Rules_2026_10-19.pdf
- EBI-style sub-only beginner rules, Dark Arts Arena: https://smoothcomp.com/en/event/30335/page/93334/rules ;
  cross-check https://submissionchallenge.com/pages/rules
- Column marks cross-checked against https://jiujitsu-news.com/a-complete-guide-to-ibjjf-legal-and-illegal-submissions/
  and https://kingskungfu.com/bjj/legal-techniques/ibjjf/

Technique mechanics:

- Kodokan/IFJ technique library for the judo throws (uchi-mata, harai-goshi, o-soto-gari, ko-uchi-gari,
  de-ashi-harai, okuri-ashi-harai, sumi-gaeshi, tani-otoshi, kata-guruma): https://judo.ijf.org/techniques/
- Flower/pendulum sweep (closed guard): https://bjjfanatics.com/blogs/news/the-flower-sweep-bjj-tutorials ,
  https://www.jitsflow.com/techniques/pendulum-flower-sweep-from-closed-guard/ ,
  https://www.ak49martialarts.com/learn/brazilian-jiu-jitsu/flower-sweep
- High crotch / head-outside single definition and head position:
  https://www.sethciasulli.com/lessons/high-crotch-head-outside-single ,
  https://www.keepkidswrestling.com/post/high-crotch-head-on-the-outside-single-leg-takedown-guide-for-beginners-parents
- Running the pipe and single-leg head position:
  https://bloodyelbow.com/2013/12/16/bloody-basics-running-the-pipe-high-crotch-edge-wrestling-single-leg-finish/

## Fixes

### 1. Mechanics (grips, head, hips, order)

- **High crotch was authored as a head-inside technique.** A high crotch is the head-outside single;
  head outside is separately prohibited for IBJJF white belts and exposed to the guillotine.
  Renamed the situation/option to a **high single with the head inside** (`high-crotch` id kept for
  compatibility), corrected the grip path, and added a blocked entry for chasing the true high crotch with
  the head outside.
- **Dogfight**: the bottom player's head was described as "outside" and the opponent as having "their own
  underhook". Corrected to head **inside/under the chin** and a **whizzer over the underhook**; the
  stand-up rationale now says the first player up with the head inside wins.
- **SLX top escape**: the knee was told to point "at their hip" (into the knee line). Corrected to turn the
  knee **away** from their hips before peeling the foot.
- **Toreando**: removed the side-specific "right foot/right hip" instruction and the wrong "hips toward
  their feet" cue; the hips circle **around** the legs to the open side.
- **Body triangle**: replaced "cross the feet above the hips / knees wide" with the actual lock (foot across
  the belly, behind the other knee, knees squeezing).
- **Rear bodylock hand strip**: removed "pull on the lowest finger" (finger manipulation is a foul);
  strip the top wrist/hand instead.
- **Kata-guruma**: no longer tells the learner to lift across the back of the neck; load the upper back and
  shoulders.
- **Counter-collar from a trapped wrist**: removed a third "free hand" that did not exist.
- **Closed-guard flower sweep** (new): same-side arm trap, foot on the same-side hip, far-knee hook, leg
  pendulum. This is a common gap; mechanics checked against the three flower-sweep sources above.
- **Open-guard tripod sweep** (new): near-ankle grip, same-side foot on the hip, other foot hooking the
  ankle, push/pull to side control.
- **Pull-to-closed-guard outcomes** where the opponent stays tall were labelled `success`; relabelled
  `partial` (you got guard but not the posture).
- **50/50 standing**: the situation said *your* leg was trapped while every option assumed you held *their*
  leg. Rewrote the detail/grips as the attacker's 50/50 with the opponent standing, and corrected the
  escape destinations.
- **Foot/shin on the face** entries were marked `illegal`. They are foul-risk/dangerous rather than a named
  illegal technique in the cited tables; changed to `dangerous` with the real risk (injury, grip on the leg).

### 2. Outcomes and opponent actions (about 80 destinations corrected)

The largest class of error was **perspective inversion**: a top-player situation sent the learner to a
situation written from the bottom player's side (e.g. `pass.hq.top.entered` → `halfg.bottom.underhook`
after "they catch half guard", or `back.hooks.top.hooks-in` → `open.bottom.seated` after "they turn in").
Every such target now follows the learner's new role:

- Top half after the opponent recovers half: `halfg.top.underhooked` / `halfg.top.crossface-underhook`,
  not `halfg.bottom.*`.
- Opponent recovers open guard while the learner is passing: `open.top.standing`, not
  `open.bottom.passer-engaged`.
- Opponent threads DLR on the passer: `pass.hq.top.they-dlr`, not `dlr.bottom.hooked`.
- Opponent turns in from back control: `closed.top.postured`, not `open.bottom.seated`.
- Opponent rolls out of turtle into guard: `pass.hq.top.entered` (or `closed.top.postured`), not
  `open.bottom.seated`.
- Bottom player gets snapped: `fh.bottom.caught`, not `fh.top.snapped`.
- Bottom player gets their back taken: `back.bottom.seatbelt-on`, not `back.seatbelt.top.secured`.
- Bottom leg-locker's opponent escapes: `slx.bottom.standing-tall` / `open.bottom.passer-engaged`,
  not `slx.top.caught`; top defender stays in `ashi.top.caught`, not `ashi.bottom.entangled`.
- Saddle counter-kneebar now ends in the new `sit.saddle.bottom.tapped-kneebar` (you lose), not the
  you-win terminal.

Also corrected: `closed.bottom.stacked` north-south pass to `ns.bottom.pinned` (was `ns.top`),
`pass.kneeslice.top.they-turn` turtle/stand-up to `turtle.top` / `open.top.standing`, and several
`back.take` threats from top situations to `back.bottom`.

### 3. Blocked and legality

- Reaping column fixed to **XLL** (IBJJF illegal; ADCC and sub-only legal) in `neutral` knee reap,
  `clinch` trip-to-reap, and `single` ankle-pick hook; the seed's own rule block says sub-only allows
  reaping.
- Striking blocked entry set to **XXX** (illegal in every ruleset), not just sub-only.
- Added the true-high-crotch blocked entry (head-outside single: prohibited for IBJJF white, restart
  standing, guillotine exposure).
- Kept the 2027 jumping-guard note and the straight-ankle IBJJF-white encoding from the seed.
- `blocked` reasons that were empty rulings now state the risk and the unlock (shin/foot on face,
  counter-collar hand count, locked-clinch reason that previously ended in a nonsense clause).

### 4. Threats, tells and reachability

Added 12 threats so the opponent's common first moves are visible and the situation is reachable:

- distance: **they pull guard**;
- closed guard: **they drop their head to stack**;
- top half: **they dive to deep half**;
- SLX: **they stand tall and strip the foot**;
- outside ashi top: **toe hold** and **they climb to the saddle**;
- 50/50: **they stand up in the entanglement**;
- HQ: **they thread the DLR hook**, **they sit up and grip the ankle**;
- knee slice: **they insert the knee shield**, **they turn away**;
- over-under: **they base and turn in**;
- leg drag: **they turn back in**.

Before: 16 guards situations were unreachable from the start (`closed.bottom.head-low` and its guillotine
terminal, `halfg.top.vs-deep-half`, `slx.bottom.standing-tall`, `saddle.top.caught` and its tap terminals,
`fifty.neutral.they-standing`, `ashi.top.tapped-toe-hold`, the six HQ/knee-slice/over-under/leg-drag
counter-situations). After the new threats and perspective fixes, `validateWorld(WORLD, SEED_GRAPH)` with
no `allowDangling` reports **0 problems** for the guards/standing content. `tests/world-full.test.ts` now
asserts the full world validates.

One low-value duplicate terminal (`saddle.top.tapped-calf-slicer`) and its one threat were removed to keep
the guards region at the test's 110-situation ceiling; the kneebar and inside-heel terminals remain.

## Checks run

- `npx tsc --noEmit`: passes.
- `node --test tests/world-standing.test.ts tests/world-guards.test.ts tests/world-full.test.ts`: 11/11
  pass. `validateWorld(WORLD, SEED_GRAPH)` now returns no problems; a transient pins-region dangling threat
  (`thr.side.bottom.flat.americana`) was fixed by the pins owner during this review and no longer appears.
- `npm test`: two unrelated pose tests (`tests/three-poses.test.ts`) still fail on joint limits/pelvis
  overlap; neither touches this region.

## Needs a coach's eye

- Flower and tripod sweep details (which foot/which hip in a given stance) are sourced but not coach-checked.
- High-crotch versus high-single naming is now conservative: the app teaches the head-inside high single and
  blocks the head-outside high crotch for IBJJF white. A coach may prefer to teach the real high crotch for
  ADCC/sub-only and label it accordingly.
- Heel-hook rotation direction (inside vs outside) is still deliberately not stated; the entries teach
  control and slow rotation, not a direction. The same applies to toe-hold and calf-slicer pressure.
- The 50/50 and saddle escapes are safety-critical; the new `saddle.bottom.tapped-kneebar` branch and the
  standing 50/50 rewrite need a live check.
- Back-control armbar leg-over-face details, body-triangle lock height, and the exact kimura hand path from
  half guard are plausible but not individually sourced.
- The full-world test is the contract: it should stay green once the pins `americana-threat` target is
  fixed. Any future content that adds a situation must add an incoming option/threat or it will fail.

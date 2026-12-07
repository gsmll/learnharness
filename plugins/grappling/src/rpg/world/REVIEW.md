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

---

# Content corrections and submission coverage (2026-12-07)

This pass fixes audit items 12–16 and 26 in `src/seed/**` and the world, resolves the four open
mechanics questions with sources, fleshes out the thin one-liners, and adds world content so every one
of the 53 submission nodes appears where it is legal or legally relevant. Everything is still
`source: "seed"`: an AI desk review against published sources, not a coach's sign-off.

## Corrections

| Audit | Was | Now | Source |
| --- | --- | --- | --- |
| 12 anaconda | Edge text threaded "under their neck and near arm" while the node and d'arce said far armpit | `t.fh-anaconda` now threads under the neck and **through the far armpit** (gator roll over the trapped shoulder), matching `s.anaconda`; d'arce stays the near-armpit thread | Wikipedia armlock; BJJ Fanatics / Jiu Jitsu Legacy anaconda write-ups (searched 2026-12-07) |
| 13 kimura | Early counter "keep the arm straight and the elbow away from the body" contradicted the world; prerequisite "shoulder and head below" was unrelated | Early: clasp or anchor the trapped hand to your own belt/thigh and keep the **elbow glued to the ribs**, turn toward the trapped arm; do not straighten. Prerequisites: wrist controlled, elbow bent and off the ribs, chest/shoulder over the upper arm. `s.kimura` now matches `sit.side.bottom.kimura-trapped` and the mount kimura defences | Digitsu "Kimura Defense"; Martial Index "Elbow In"; Ippo kimura defence (searched 2026-12-07) |
| 14 americana | "Elbow pulled toward the hip", "elbow low" | Summary/prereq/mechanism now say the **wrist slides along the mat toward their hip while the elbow lifts** (paintbrush) | FloGrappling americana; Kingz americana guide; InGrappling "Paintbrush" (searched 2026-12-07) |
| 15 can opener | Early "keep the legs tight", late "stand up" — both impossible/backwards for the closed-guard bottom player | Early: tuck the chin, peel a wrist, **open the guard** and put the feet on the hips; late: open deliberately, frame the hips and push away, tap if the neck is loaded. Note says the closed guard is the anchor and the bottom player cannot stand while it is closed | Grapplearts "Neck Crank Defenses"; InGrappling can-opener escape; BJJ Graph can-opener defender (searched 2026-12-07) |
| 16 bicep slicer | Edge said "shin behind the elbow and extend" | `t.closed-bicep-slicer` now folds the forearm toward the shoulder (**flexion) around the wedge**, matching the node's compression mechanism | BJJ World bicep slicer; seed's existing compression text |
| 26 turn to knees | Framed as a normal mount escape, weighted 46% vs elbow-knee 25%; dilemma `mount-climbs` sent the learner to turtle | Reframed everywhere as a **last resort that gives the back**: `t.mount-to-turtle` is "last resort", the FLAT and HIGH mount options are reweighted below elbow-knee and upa (FLAT: 16.7% vs 25% / 20%), and `d.mount-climbs` now answers high mount with **half guard via the elbow-knee**, not turtle | Audit; mount-escape instruction (elbow-knee/upa as the high-percentage escapes) |

## Ambiguities resolved

- **9 single leg, head outside.** Kept the content (prohibited but not penalised, restart standing) and
  fixed the citation: IBJJF Rules Book v6.1 art. **1.3.11**; the 2026 book numbers it **1.3.10**. The
  position note now gives both and the 2026 number. Sources: IBJJF v6.1 PDF; the 2026 Rules Book
  transcription; Kings Kung Fu IBJJF summary.
- **20 arm triangle.** "Trapped arm" was ambiguous. Both nodes and the edge now say: dismount to the
  **side your head is on — the side the trapped arm is pressed against** — keep the head low and walk the
  hips past their centreline. Sources: Method Jiu-Jitsu; BJJ Graph arm-triangle attacker; Digitsu
  arm-triangle; Taipei BJJ. Staying square or dismounting the other way is explicitly called out as the
  error.
- **29 banana split from 50/50.** Sources support the banana split as a leg-entanglement/truck/lockdown
  finish, not a standard 50/50 attack. The node now says so, and the world keeps the 50/50 branch only
  when the **free leg is extended and exposed**, labelled low-percentage. Legality unchanged (IBJJF row 1
  restricts only ages 4–12). Sources: Let's BJJ banana-split glossary; BJJ Fanatics banana split; Jiu
  Jitsu Legacy banana split.
- **O-soto "back leg".** The `requires` and `t.o-soto-gari` now name the **near leg you are about to reap**
  and the weight on its heel. Sources: JudoLearn, JudoSensei, tatami.wiki o-soto-gari.

## Thin one-liners fleshed out

Wrist lock (hand pinned against mat/chest, elbow controlled, slow small-joint finish; early hand open and
elbow tucked, late line the wrist up and sit up), back triangle (trapped shoulder + leg, no angle change
needed because the back is turned; strip the leg and slide the shoulders down to defend), and: Japanese
and Peruvian neckties, gogoplata, bulldog, chicken wing, estima lock, knee slicer, banana split, twister,
crucifix crank, chin-strap crank. The gogoplata is now described as primarily an **airway** choke, the
Peruvian as a **leg-over-and-extend** finish (not a figure-four around the neck), and the Japanese as a
**gable-grip shoulder drop**; all three notes say a crank finish can be stopped as a spinal lock.

## Coverage: 53/53 submissions

Every submission node is now referenced by a terminal (`terminal.submissionId`), a legal option
(`option.graphId`) or a blocked/illegal entry (`blocked.graphId`) in `WORLD`. Before this pass 38/53 were
referenced; 15 were missing. New content by region:

- **Pins.** Buggy choke from bottom side control and half guard: `sit.side.bottom.buggy`, the
  `tap-buggy` terminal, an entry from `sit.side.bottom.flat` and from `sit.halfg.bottom.flattened`, a
  sweep, a bail to half guard, two blocked entries, and a top-side tell (`thr.side.top.settled.buggy`)
  with a posture-up defence. Wrist lock already had a blocked entry; baseball-bat and paper-cutter
  blocked entries now point at the submissions and say "no-gi / Gi-only".
- **Standing.** Japanese and Peruvian neckties from the front-headlock thread (`sit.fh.top.necktie`, two
  terminals, a d'arce fallback, two blocked entries, two threats); bulldog from the turtle ride
  (`tap-bulldog`); back triangle from both the hooks and the two-handed RNC defence
  (`tap-back-triangle`); chicken wing from the seat-belt chin-tuck (`tap-chicken-wing`); crucifix-crank
  blocked entries retargeted at `s.crucifix-crank`; head-outside single-leg citation fixed.
- **Guards.** Gogoplata option from the overhook angle plus its terminal (the old low-percentage block
  now points at `s.gogoplata`); estima lock and knee slicer options from the saddle, both `XLX` and
  filtered under IBJJF white, with matching `blocked` entries in the hide-the-heel situation for white
  belt/sub-only; banana split from the standing 50/50 (legal `LLL`, low percentage); gi chokes
  cross-collar and loop blocked with a "no-gi / Gi-only" note; bicep-slicer block retained.
- **Everything else** was already referenced. The full list of the 15 that were missing before:
  buggy, japanese-necktie, peruvian-necktie, gogoplata, bulldog, cross-collar, loop, baseball-bat,
  paper-cutter, back-triangle, chicken-wing, estima-lock, knee-slicer, banana-split, crucifix-crank.

`WORLD` is now 325 situations / 926 options / 386 blocked / 389 threats. All new sim content is
annotated; `validateSim(WORLD, SIM)` is clean and `validateWorld(WORLD, SEED_GRAPH)` is clean.

## Sources for the new coverage

- **Buggy choke**: Jiu Jitsu Legacy "The Buggy Choke"; BJJ Fanatics "Buggy Choke with Jacob Rodriguez";
  Sensō Jiu Jitsu "What is the buggy choke"; LowKickMMA "Buggy Choke". Mechanics used: turn onto the
  side, near knee to the chest, arm under the knee, wrap the top leg over the head and near arm, gable
  grip under the knee, triangle the legs and crunch onto the outside hip.
- **Japanese / Peruvian neckties**: Let's BJJ "Peruvian Necktie into Japanese Necktie"; Cage Potato
  "Japanese Necktie: How It Works"; LowKickMMA "Gable Grip"; Grappling.Games "Japanese Necktie".
- **Gogoplata**: BJJEE "BJJ 101: The Gogoplata"; The BJJ Journal "Gogoplata"; Open BJJ gogoplata.
- **Bulldog**: InGrappling "Bulldog Choke"; Jiu Jitsu Legacy "The Bulldog Choke"; Evolve Daily bulldog.
- **Back triangle**: Grapplearts "Triangle Chokes from the Back"; Let's BJJ / Jordan Preisinger back
  triangle; Chube Jitsu back-mount triangle.
- **Chicken wing**: InGrappling "Chicken Wing Ride" (folkstyle control; the seed treats the shoulder
  rotation as the finish, so the text presents control + lock).
- **Estima lock**: Jiu Jitsu Legacy, BJJ Fanatics, BJJ Heroes, Elite Sports (foot trapped against the
  abdomen/hip, RNC-style grip, rotational foot/ankle lock).
- **Banana split**: Let's BJJ glossary, BJJ Fanatics, Jiu Jitsu Legacy, Evolve Daily.
- **Knee slicer / twister / crucifix / chin strap / wrist lock**: the seed's existing legality sources,
  with mechanics checked against the same rules text and general instruction; these are low-frequency
  techniques and remain the least coach-verified entries.

## Checks run

- `npx tsc --noEmit`: passes at the end of this pass (the earlier in-progress errors in other owners'
  files `src/curriculum.ts`, `src/holes.ts` and `src/ui/today/index.ts` were fixed by their owners).
- `validateWorld(WORLD, SEED_GRAPH)`: 0 problems, full reachability.
- `validateSim(WORLD, SIM)`: 0 problems.
- `tests/world-full`, `world-pins`, `world-guards`, `world-standing`, `seed`, `sim-annot-pins`,
  `sim-annot-guards`, `sim-annot-standing`, `sim-validate`: all pass (64 tests).

## Still needs a coach's eye

- The Japanese and Peruvian necktie finishes and the gogoplata are described from written/video sources,
  not drilled; the exact hand and leg path varies by instructor.
- The buggy choke entry (arm under the knee, then triangle) has several instructor variants; the entry
  conditions in the world are the conservative "head low and near arm across your body" version.
- Estima-lock foot placement is described as abdomen/hip/armpit because sources differ; the finish is
  taught as a slow rotational foot-and-ankle lock, not a knee slicer.
- Chicken wing: the seed still treats the shoulder rotation as a submission; many schools teach the
  position as control only. The text says both.

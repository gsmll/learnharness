# Situation-world review: pins (2026-12-06)

Scope: every situation, option, blocked move and threat in `src/rpg/world/pins/**` and
`src/rpg/world/pins.ts` (side control both sides, the kimura-trap web, the kesa family, knee on belly,
north-south, and the mount family: settled, high, S-mount, technical, low). The contract
(`src/rpg/types.ts`, `src/rpg/validate.ts`) is untouched and every entry remains `source: "seed"`.
This is an AI desk review against published instruction and rulebooks, **not** a coach's sign-off.

## Method

1. Read all 117 situations / 307 options / 91 blocked / 144 threats that existed at the start, then every
   added entry. Checked each step against the stated grips, who is on which side, head position, hip
   position, and which hand/foot is where.
2. Replayed every outcome and threat as a learner-perspective transition. This included an automated
   perspective audit of every internal target and every external canonical target: a top situation must
   not land in a `*.bottom.*` situation unless the opponent actually reversed, and vice versa.
3. Checked every `legality` object against the three columns encoded in `src/seed/subs.ts`
   (IBJJF white, ADCC, EBI-style sub-only), and every `blocked` reason against the rule cited there.
4. Checked each threat's `tell` is visible or feelable from the learner's position, and that every
   `answer` is an option from the same situation that actually addresses the threat.
5. Filled missing high-percentage branches, including all 18 situations that had only 2 options.
6. Ran `validateWorld(WORLD, SEED_GRAPH)` with no `allowDangling` (via `tests/world-full.test.ts`) and
   `npm test`.

Current size: **126 situations (42 terminal), 342 options, 93 blocked, 154 threats**. No non-terminal
situation has fewer than 3 options; the 18 two-option situations are gone.

## Sources

Legality (the same columns as the seed graph):

- IBJJF Rules Book v6.1 (June 2024), art. 6.2.3 M illegal-moves table:
  https://www.ligabjj.com/ibjjfrules/2024JUN_IBJJF_Rules_EN.pdf (linked from https://ibjjf.com/books-videos/)
- IBJJF 2027 rules update: https://ibjjf.com/rule-changes-2027 and
  https://ibjjf.com/news/official-ibjjf-rules-update
- ADCC 2026 rulebook: https://adcc-official.com/pages/adcc-rules and
  https://cdn.shopify.com/s/files/1/0679/7950/9959/files/ADCC_Rules_2026_10-19.pdf
- EBI-style sub-only beginner rules, Dark Arts Arena:
  https://smoothcomp.com/en/event/30335/page/93334/rules ; cross-check
  https://submissionchallenge.com/pages/rules
- Column marks cross-checked against
  https://jiujitsu-news.com/a-complete-guide-to-ibjjf-legal-and-illegal-submissions/ and
  https://kingskungfu.com/bjj/legal-techniques/ibjjf/

Judo pins:

- Kodokan Definitions of Judo Techniques (kesa-gatame, kuzure-kesa-gatame, ushiro-kesa-gatame,
  kata-gatame): https://kdkjudo.org/wp-content/uploads/2024/07/Kodokan-Definitions-of-Judo-Techniques-01.10.2022.pdf
- Katame-no-kata, kesa and kata-gatame execution and escape signals: https://judoinfo.com/katakata/
- Kesa-gatame: https://judo.guide/en/osaekomi-waza/kesa-gatame/
- Kuzure-kesa-gatame (far-armpit underhook): https://judo.guide/en/osaekomi-waza/kuzure-kesa-gatame/
- Ushiro-kesa-gatame: https://judo.guide/en/osaekomi-waza/ushiro-kesa-gatame/
- Kuzure kesa as the BJJ modified scarf hold:
  https://digitsu.com/t/kuzure-kesa-gatame

Side control, kimura, Americana, north-south:

- Basic side control: crossface, underhook, hip-to-hip pressure: https://www.grapplearts.com/what-is-side-control/
- Near underhook and far crossface: https://ingrappling.com/technique/top-positions/side-control/
- Vagner Rocha kimura trap: https://www.flograppling.com/video/6356344-vagner-rocha-basic-kimura-trap ;
  system overview: https://kimuratrap.com/
- Americana wrist-pin and paintbrush mechanics:
  https://ingrappling.com/technique/kimura/americana/ and
  https://thejiujitsumindset.com/blogs/encyclopedia/americana-keylock
- Marcelo Garcia north-south choke: https://bjjfanatics.com/blogs/news/learn-marcelo-garcia-s-famous-north-south-choke

Mount family:

- Technical mount knee/foot geometry: https://digitsu.com/t/technical-mount
- S-mount geometry: https://digitsu.com/t/s-mount
- Mounted triangle finish and escape angle: https://ingrappling.com/technique/triangle/mounted-triangle/ and
  https://ingrappling.com/technique/escapes/mounted-triangle/
- Roger Gracie arm-triangle finishing/dismount details:
  https://www.bjjee.com/articles/roger-gracie-shares-the-best-arm-triangle-finishing-details/
- KOB-to-mount step-over timing: https://bjjgraph.org/Transitions/KOB-to-Mount/Attacker
- Gift-wrap arm control (behind the back and across-the-neck variations):
  https://bjj-world.com/bjj-gift-wrap-mount-and-back/ and
  https://evolve-university.com/blog/how-to-use-the-gift-wrap-to-improve-your-bjj/

## Fixes

### 1. Mechanics (grips, head, hips, order)

At least 30 distinct corrections. The main classes:

- **Side control arm roles.** Made explicit that the far arm cross-faces and the near arm underhooks the
  near arm (or controls the far hip), and fixed the kesa transition to clamp the near arm under the
  near armpit while the head-side arm wraps the head. The previous text could be read as one arm doing
  both jobs.
- **Kesa family.** Kuzure kesa was described as an underhook on the *near* arm; the Kodokan and BJJ
  modified-scarf descriptions put the near arm under the **far** armpit. Rewrote the position, the
  kesa→kuzure transition, and the attack prerequisites. Corrected the kesa kimura so it does not claim
  the head is released (the head stays trapped by the armpit/chest, not by the attacking hand).
- **Technical mount.** The knee was on the ribs in several places. In technical mount the knee is up
  beside the far shoulder/head and the other foot posts beside the near hip; fixed the settled position,
  both entries, the bridge/turn entries, the back-take, armbar, triangle, tighten, return and the
  blocked "sit on the posted foot" entry.
- **S-mount.** The knee must be under the shoulder of the **trapped arm**, with the heel on the
  **opposite** hip. Fixed the settled position, high-mount shift, frame-push entry, armbar, triangle
  switch, tighten and the arm-isolated finish. The earlier text had both "far" shoulder and "far" hip,
  which is geometrically impossible.
- **Mounted triangle.** Added the missing finish angle: after locking the figure-four, fall/rotate to the
  trapped-arm side; a mounted triangle held square is a leg across the face, not a choke. Fixed the
  high-mount, isolated-arm, S-mount and technical-mount versions.
- **Arm triangle.** Removed "lift the elbow" from the finish (it turns the choke into a neck crank).
  The finish is shoulder/chest pressure plus the hip walk; the side-control branch walks to the head,
  the mount branch dismounts to the trapped-arm side and uses `side-reset` when the angle is wrong.
- **Americana.** Made the wrist-flat / elbow-low / drag-toward-the-hip sequence consistent across
  side control, kuzure kesa, mount and S-mount: the wrist stays on the mat, the elbow is low, and it
  lifts only at the very end. Removed contradictory "elbow glued to the mat" vs "lift the elbow" lines.
- **KOB.** Knee is on the lower ribs/upper belly, not the sternum or throat. Corrected KOB→mount order
  to move the base leg first while keeping knee pressure, then settle the knee. Added the far-arm
  armbar (a high-percentage KOB attack that was missing).
- **Kesa / KOB / north-south details.** Corrected the whizzer/pummel (you cannot slide *under* an arm
  that is already under your armpit), the kesa→kuzure path, the north-south choke grip (gable grip, elbow
  tight; no "lift the arm"), the Ezekiel hand path (free hand behind the head, not gripping your own
  wrist), and the KOB bottom technical stand-up.
- **Side-bottom turtle escape.** Turn **away** from the crossface, not into the near underhook; the old
  text sent the learner into the underhook while calling it a turtle escape.

### 2. Outcomes and opponent actions (55 perspective/target corrections)

The largest mechanical error class was the same one found in the standing/guards review: top situations
sending the learner to bottom situations after the opponent merely "recovered half guard".

- 55 outcomes in `mount-top.ts` used `sit.halfg.bottom.flattened` after the bottom player recovered half
  guard from mount. The learner is still the top player, so 47 now target
  `sit.halfg.top.crossface-underhook` and 8 genuine sweeps/stacks target
  `sit.closed.bottom.they-postured` (the learner ends in the opponent's closed guard).
- Rechecked every internal and external target after the change with a script: the only internal
  perspective changes are three bottom→top **reversals** (side-control bridge-roll ×2, north-south
  kimura roll-through), which are intentional and labelled `success`. The remaining top→bottom external
  targets are all genuine upa/bridge/trap-and-roll/stack outcomes labelled `countered`, `reversal` or
  `stuffed`, or the learner legitimately ends in a bottom guard after being swept.
- No top situation now targets a `tapped-*` terminal, and no bottom situation targets a `tap-*`
  terminal. "You lose" finishes always end in `tapped-*`.
- Corrected the S-mount "take the back" branch: it now triggers on the shoulder turning **away** from
  the trapped arm, not into it, and the outcome text matches.
- Relabelled one outcome that finished the armbar (the S-mount clasp break) from `countered` to
  `success`.

### 3. Blocked and legality (9 code changes + 4 reason rewrites)

- **Neck cranks.** The generic neck-crank blocks were encoded `XLX` (ADCC legal). ADCC bans neck cranks;
  changed eight generic neck-crank blocks to `XXX` and updated the reasons. The two can-opener entries
  stay `XLX` because the seed graph and the ADCC rulebook explicitly allow the can opener.
- **KOB bottom leg attack.** "Twist their knee or ankle as they stand on it" was `XXX` while the same
  page says ADCC allows twisting leg locks. Changed to `XLL` (IBJJF white illegal, ADCC legal, sub-only
  illegal), matching the seed's leg-lock columns.
- Reworded the throat-frame, knee-on-throat, knee-on-face and mounted-triangle slam blocks so the stated
  reason matches the risk (foul/injury vs a named illegal technique) and so the slam warning is about
  the learner lifting and dropping, not about the top player being dropped.

### 4. Threats, tells and answers

- Added the missing **Americana** threat from side control bottom, with its own bottom situation and
  finish terminal (the old region only had a kimura branch).
- Added the missing **Ezekiel** threat and bottom situation from mount (the top had an Ezekiel option
  but the bottom had no answer).
- Fixed answer sets: side top bridge-roll no longer answers with "step to mount"; the mount upa threat
  answers with technical mount instead of climbing high; the KOB belly-down threat answers with the
  turtle ride/mount instead of north-south; the north-south choke and kimura threats now list the new
  wrist-peel and roll-through answers.
- Every tell was checked to be an observable action (grip, elbow, hip, knee or shoulder) rather than a
  hidden intention.

### 5. Gaps filled

- **35 new options** (307 → 342), including all 18 two-option situations (19 options, because
  `sit.kob.top.turning-away` needed two).
- **4 new non-terminal situations** (80 → 84 non-terminal; 117 → 126 total):
  `sit.side.bottom.americana-threat`, `sit.mount.top.gift-wrap`, `sit.mount.bottom.ezekiel`,
  `sit.mount.bottom.gift-wrap`.
- **5 new terminals** (37 → 42): Americana from side control bottom, armbar from kuzure kesa,
  armbar from KOB, gift-wrap armbar from mount, Ezekiel from mount.
- High-percentage additions: KOB far-arm armbar, KOB technical stand-up, KOB turtle ride, gift-wrap
  (mount) with its bottom defense, Ezekiel bottom defense, Americana bottom defense, third branches in
  all 18 sparse situations (north-south armbar from the kimura trap, armbar on the
  turning/straightening arm, kimura finish during the shrimp, kimura from the head-push,
  reverse-triangle reset, wrist peel, roll-through).

## Checks run

- `npm run typecheck` — passes.
- `npm test` — 152/152 pass, including `tests/world-pins.test.ts` and
  `tests/world-full.test.ts` (`validateWorld(WORLD, SEED_GRAPH)` clean).
- `validateWorld(mergeWorld([PINS]), SEED_GRAPH, { allowDangling: true })` — 0 problems.
- Automated perspective/terminal audit — 0 top→bottom terminal inversions, 0 bottom→top terminal
  inversions, 0 two-option situations, 0 non-terminal situations with fewer than 3 options.

## Needs a coach's eye

- **Kesa orientation and kuzure variant.** The app teaches kesa facing the head and kuzure as the
  far-armpit underhook, following the Kodokan/judo.guide descriptions. Many BJJ schools use "kuzure
  kesa" for a near-arm underhook variation and may orient the body differently; confirm the house
  naming before teaching it as a fixed position.
- **Technical mount side choice.** I standardised on knee by the far shoulder/head and foot by the near
  hip. Which shoulder is "far" depends on which way the opponent turns; a coach should confirm the
  cue works for both left and right turns and whether the school teaches the shin across the back.
- **S-mount geometry.** Knee under the trapped-arm shoulder, opposite foot on the hip, wrist at the
  sternum, elbow on the hip line. This is internally consistent and matches the cited S-mount guides,
  but the exact heel placement varies by instructor; check it against the learner's preferred armbar.
- **Mounted triangle finish angle.** Sources disagree on "roll to the side of the leg under the head"
  vs "pivot away from the trapped arm". I used the trapped-arm side, which matches the finish-side
  descriptions; a live check is needed.
- **Americana timing.** Sources disagree on whether the elbow lifts during the drag or only at the
  end. This pass follows the audit and the paintbrush descriptions: wrist flat, drag to the hip, elbow
  lifts as it travels, never pushed toward the head. A coach may prefer a later lift.
- **Arm triangle finish.** Both branches dismount to the **trapped-arm side** (the side your head is on,
  where their arm is pressed), keep the head low and walk the hips past their centreline. The exact hip
  walk and how far to square up should be checked against the coach's finish.
- **KOB→mount order.** The app teaches base leg first, then knee; some schools teach knee first. Both
  exist; confirm the house version.
- **Ezekiel hand path.** No-gi Ezekiel with the free hand behind the head is the version taught here.
  Some schools grip their own wrist instead; confirm which the learner will drill.
- **Gift wrap.** The app teaches the wrist threaded behind the opponent's back. Other schools teach the
  arm across the neck or a kimura-style loop around the head and arm; confirm which version the learner
  will drill before treating the armbar/back-take branches as fixed.
- **Weights.** Every weight is a desk estimate for a 145 lb white belt against a resisting opponent of
  similar level. They are plausible orderings, not measured probabilities; a coach should recalibrate
  after live rounds.
- **New situations and 3D.** The new situations resolve to their position-level fallback poses. They
  have no bespoke poses or keyframes, so the visual check is still outstanding.
- **Legality edge cases.** Waki-gatame is legal because the IBJJF table does not name it; the can opener
  is ADCC-legal but sub-only-illegal; generic neck cranks are `XXX`. Re-check before 2027-01-01 and
  before any specific event, because promoter rules differ.
- **Beginner safety.** The turtle escape "turn away from the crossface" and the Ezekiel turn-to-knees
  escape are plausible but put the back at risk; a coach should decide whether a white belt should use
  them or prefer the frame-and-shrimp route.

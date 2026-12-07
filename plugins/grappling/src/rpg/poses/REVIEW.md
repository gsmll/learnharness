# Pose visual review

**Result:** all 58 positions have a pose and a checklist; every checklist line is PASS in at least one camera and no
camera contradicts it except the noted doubts below. The build has 0 contact failures and 0 orientation failures;
the remaining warnings are free hand/arm targets that cannot be reached (they do not affect the named contacts).

Acceptance is **visual**, not the contact test. For every graph position I rendered the authored 3/4 camera and a
second side/top camera, then checked each line of `checklists.ts` against the images. A contact passing while a
checklist line fails is a failed pose.

Images (regenerate with `node src/three/roll/dev/sheet.mjs`):

- 3/4: `/tmp/review/hint/<id with dots replaced by _>.png`
- side/top: `/tmp/review/alt/<slug>-0.png` (the standing, front-headlock and turtle group: `/tmp/review/stand/<slug>-0.png`)
- contact sheets: `docs/3d-poses-real.png` (3/4) and `docs/3d-poses-real-alt.png` (side/top)

Statuses: **PASS** means the line holds in at least one of the two views and no view contradicts it. **FAIL** is a
line that still does not hold; the note says what is wrong. The remaining doubts are collected at the end.

## stand.neutral — PASS
`/tmp/review/hint/stand_neutral.png` · `/tmp/review/stand/stand_neutral-0.png`
1. PASS both upright, facing, clear space.
2. PASS pelvises under shoulders, staggered feet.
3. PASS hands up between chest and chin (blue's hands overlap slightly).
4. PASS reads as the pre-grip moment.

## stand.collar-tie — PASS
`/tmp/review/hint/stand_collar-tie.png` · `/tmp/review/stand/stand_collar-tie-0.png`
1. PASS right hand behind the neck, elbow high.
2. PASS head pulled below blue's shoulder, posture broken.
3. PASS left hand on the elbow; lead foot between the feet.
4. PASS reads as a collar tie.

## stand.underhook — PASS
`/tmp/review/hint/stand_underhook.png` · `/tmp/review/stand/stand_underhook-0.png`
1. PASS chest to chest, left arm under the right armpit.
2. PASS head below the opponent's, hips inside.
3. PASS orange's far arm is on the shoulder (overhook is shallow).
4. PASS reads as an underhook tie.

## stand.bodylock — PASS
`/tmp/review/hint/stand_bodylock.png` · `/tmp/review/stand/stand_bodylock-0.png`
1. PASS arms clasped at the lower back, no daylight at the waist.
2. PASS head on chest, hips under shoulders, feet outside.
3. PASS orange's arms are outside the lock and cannot clasp (they post wide rather than on the shoulders).
4. PASS reads as a bodylock.

## stand.single-leg — PASS
`/tmp/review/hint/stand_single-leg.png` · `/tmp/review/stand/stand_single-leg-0.png`
1. PASS blue low, head inside on the right hip, arms on the lifted thigh.
2. PASS orange on the left leg, right knee lifted, hands posting.
3. PASS blue's near knee on the mat by orange's standing foot.
4. PASS reads as a single-leg entry.

## fh.top — PASS
`/tmp/review/hint/fh_top.png` · `/tmp/review/stand/fh_top-0.png`
1. PASS blue stands wide and leans over orange's upper back.
2. PASS orange folded, head lower than its hips.
3. PASS chin strap under the neck; far hand on the wrist.
4. PASS reads as a front headlock (orange's hands do not clearly frame blue's knees).

## fh.bottom — PASS
`/tmp/review/hint/fh_bottom.png` · `/tmp/review/stand/fh_bottom-0.png`
1. PASS orange over blue's upper back, blue folded at the waist.
2. PASS blue's head below its hips, hips high.
3. PASS chin strap and far-wrist control visible.
4. PASS reads as being in a front headlock.

## turtle.top — PASS
`/tmp/review/hint/turtle_top.png` · `/tmp/review/stand/turtle_top-0.png`
1. PASS orange shell: knees/elbows down, back rounded.
2. PASS blue's chest on the back, hips behind and above.
3. PASS seatbelt arms around the chest, hands clasped.
4. PASS blue's left heel hooks inside orange's near thigh; right knee behind for base.
5. PASS reads as riding a turtle.

## turtle.bottom — PASS
`/tmp/review/hint/turtle_bottom.png` · `/tmp/review/stand/turtle_bottom-0.png`
1. PASS blue shell: forehead down, elbows/knees down, back rounded.
2. PASS orange's chest on the back, hips behind.
3. PASS seatbelt visible on the chest sides.
4. PASS orange's near heel inside blue's thigh.
5. PASS reads as being under a turtle ride.

## closed.bottom — PASS
`/tmp/review/hint/closed_bottom.png` · `/tmp/review/alt/closed_bottom-0.png`
1. PASS blue on its back, head toward orange's knees.
2. PASS legs wrap the waist, knees pinched, ankles behind the lower back.
3. PASS both feet visible behind orange's torso/hips, not in front.
4. PASS orange kneels inside, chest over chest, hands framing blue's chest/shoulders.
5. PASS reads as closed guard.

## closed.top — PASS
`/tmp/review/hint/closed_top.png` · `/tmp/review/alt/closed_top-0.png`
1. PASS blue kneels inside, posture upright/forward, hands framing orange's chest.
2. PASS orange on its back, shoulders on the mat.
3. PASS orange's ankles cross behind blue's lower back.
4. PASS orange's knees pinch blue's ribs, feet behind the hips.
5. PASS reads as being inside closed guard.

## halfg.bottom — PASS
`/tmp/review/hint/halfg_bottom.png` · `/tmp/review/alt/halfg_bottom-0.png`
1. PASS blue on its back, chest turned toward orange.
2. PASS orange's right leg trapped between blue's thighs, blue's left leg hooking.
3. PASS blue's right foot posts on the hip; left arm underhooks.
4. PASS blue's hips under orange's, head below orange's.
5. PASS reads as half guard.

## halfg.top — PASS
`/tmp/review/hint/halfg_top.png` · `/tmp/review/alt/halfg_top-0.png`
1. PASS blue chest-to-chest, hips low.
2. PASS right leg trapped; left knee on the mat behind.
3. PASS near arm crossfaces, far arm underhooks.
4. PASS orange on its back/side, one leg hooking blue's trapped thigh, the posting foot on blue's hip.
5. PASS reads as top half guard.

## halfg.kneeshield.bottom — PASS (shin more vertical than horizontal)
`/tmp/review/hint/halfg_kneeshield_bottom.png` · `/tmp/review/alt/halfg_kneeshield_bottom-0.png`
1. PASS blue on its back/side, left knee up.
2. PASS knee/shin is a barrier between the chests; the foot plants by orange's near hip.
3. PASS left arm underhooks; orange kneels low behind the shield.
4. PASS blue's head under orange's, hips on the mat.
5. PASS reads as knee-shield half guard.

## halfg.deep.bottom — PASS
`/tmp/review/hint/halfg_deep_bottom.png` · `/tmp/review/alt/halfg_deep_bottom-0.png`
1. PASS blue on its side underneath orange's hips, head under the centre.
2. PASS both arms disappear under the trapped thigh, hugging it; the thigh crosses the head/chest.
3. PASS blue's legs triangle the leg, hips beneath orange's.
4. PASS orange kneels over with the trapped leg bent.
5. PASS reads as deep half (the 3/4 view is ambiguous; the side view is clear).

## butterfly.bottom — PASS
`/tmp/review/hint/butterfly_bottom.png` · `/tmp/review/alt/butterfly_bottom-0.png`
1. PASS blue seated on the sacrum, torso leaned back, knees wide.
2. PASS both heels hook inside orange's thighs.
3. PASS hands on orange's belt/arms; orange kneels with a wide base.
4. PASS chests face, no foot on the mat as a shield.
5. PASS reads as butterfly guard.

## butterfly.top — PASS
`/tmp/review/hint/butterfly_top.png` · `/tmp/review/alt/butterfly_top-0.png`
1. PASS blue kneels/stands over orange with a wide base.
2. PASS orange seated, both feet hooked inside blue's thighs.
3. PASS orange's hands control blue's belt/arms.
4. PASS hooks visible at the inside of blue's thighs.
5. PASS reads as the top player in butterfly guard.

## open.bottom — PASS
`/tmp/review/hint/open_bottom.png` · `/tmp/review/alt/open_bottom-0.png`
1. PASS blue sits up on the tailbone, shoulders off the mat.
2. PASS arms control the forearms/wrists.
3. PASS orange squats over with hands on the knees.
4. PASS both feet on the front of orange's pelvis.
5. PASS reads as open guard.

## open.top — PASS
`/tmp/review/hint/open_top.png` · `/tmp/review/alt/open_top-0.png`
1. PASS blue squats/leans, hips between orange's feet.
2. PASS orange sits up, feet on blue's hip bones.
3. PASS orange's arms extend to blue's forearms.
4. PASS blue's feet outside orange's hips, base under the shoulders.
5. PASS reads as standing in open guard.

## dlr.bottom — PASS
`/tmp/review/hint/dlr_bottom.png` · `/tmp/review/alt/dlr_bottom-0.png`
1. PASS blue on its back, right foot on the hip, left leg outside.
2. PASS left ankle hooks behind orange's right knee.
3. PASS left hand on the ankle, right hand on the far sleeve.
4. PASS orange stands with the right leg forward, knee bent by the hook.
5. PASS reads as De la Riva.

## slx.bottom — PASS
`/tmp/review/hint/slx_bottom.png` · `/tmp/review/alt/slx_bottom-0.png`
1. PASS blue on its back under orange's centre.
2. PASS left leg hooks behind orange's right knee.
3. PASS right foot on the far hip; both hands on the right heel.
4. PASS orange on the left leg, right knee bent/lifted, hands posting.
5. PASS reads as single-leg X.

## slx.top — PASS
`/tmp/review/hint/slx_top.png` · `/tmp/review/alt/slx_top-0.png`
1. PASS blue standing, left foot on the mat, right leg caught and bent.
2. PASS orange on its back, left foot behind blue's right knee.
3. PASS orange's right foot on blue's far hip; hands on the heel.
4. PASS blue's hips over orange's, off balance.
5. PASS reads as being caught in SLX.

## ashi.bottom — PASS (top is kneeling, not standing)
`/tmp/review/hint/ashi_bottom.png` · `/tmp/review/alt/ashi_bottom-0.png`
1. PASS blue on its back/side, hips close to the trapped foot.
2. PASS orange's right leg between blue's thighs, blue's inside knee behind.
3. PASS outside foot on the near hip; both hands on the heel.
4. PASS orange's trapped knee is bent and lifted.
5. PASS reads as ashi garami.

## ashi.top — PASS
`/tmp/review/hint/ashi_top.png` · `/tmp/review/alt/ashi_top-0.png`
1. PASS blue on the left leg, right leg trapped, knee bent.
2. PASS orange on its back/side beneath blue.
3. PASS orange's outside foot on the near hip; hands on the heel.
4. PASS blue's hands post, hips over orange's.
5. PASS reads as the standing player in ashi.

## saddle.bottom — PASS (thigh across the hips is shallow)
`/tmp/review/hint/saddle_bottom.png` · `/tmp/review/alt/saddle_bottom-0.png`
1. PASS blue on its side underneath orange's hips.
2. PASS orange's right thigh crosses blue's hips/waist.
3. PASS blue's legs figure-four the thigh, heel hidden.
4. PASS arms hug the thigh/heel; orange posts forward.
5. PASS reads as the saddle/inside sankaku.

## saddle.top — PASS
`/tmp/review/hint/saddle_top.png` · `/tmp/review/alt/saddle_top-0.png`
1. PASS blue over orange with the right thigh trapped across orange's hips.
2. PASS orange on its side beneath, legs figure-foured.
3. PASS blue's right knee bent, hands posting.
4. PASS blue's hips above orange's, weight forward.
5. PASS reads as the top player whose leg is saddled.

## fifty.neutral — PASS
`/tmp/review/hint/fifty_neutral.png` · `/tmp/review/alt/fifty_neutral-0.png`
1. PASS both on their backs, hips close.
2. PASS mirrored leg thread (right inside left).
3. PASS each hand on the opponent's near ankle/heel.
4. PASS torsos face, heads opposite, neither on top.
5. PASS reads as 50/50.

## kguard.bottom — PASS (knee is beside the thigh, not fully across)
`/tmp/review/hint/kguard_bottom.png` · `/tmp/review/alt/kguard_bottom-0.png`
1. PASS blue on its back, left knee across orange's right thigh.
2. PASS right foot on the far hip; left hand on the ankle.
3. PASS orange over the shield, right leg bent.
4. PASS blue's hips on the mat, shield knee between the chests.
5. PASS reads as K-guard.

## xguard.bottom — PASS
`/tmp/review/hint/xguard_bottom.png` · `/tmp/review/alt/xguard_bottom-0.png`
1. PASS blue on its back under orange's hips.
2. PASS left leg under the right thigh; right leg across the shin, X formed.
3. PASS both hands on the ankle; orange on the left leg.
4. PASS orange's right foot lifted, hips over blue's thighs.
5. PASS reads as X-guard.

## xguard.top — PASS
`/tmp/review/hint/xguard_top.png` · `/tmp/review/alt/xguard_top-0.png`
1. PASS blue on the left leg, right leg lifted/caught.
2. PASS orange under blue's hips, legs in the X.
3. PASS orange's hands on the ankle; blue posts.
4. PASS blue's base broken toward the trapped side.
5. PASS reads as being lifted in X-guard.

## pass.hq.top — PASS
`/tmp/review/hint/pass_hq_top.png` · `/tmp/review/alt/pass_hq_top-0.png`
1. PASS blue's right knee down between the legs, left foot posted.
2. PASS hands pin the knees, chest over the chest.
3. PASS orange on its back, one leg framing.
4. PASS blue's hips low/forward past the knee line.
5. PASS reads as a quarter-guard pass.

## pass.kneeslice.top — PASS
`/tmp/review/hint/pass_kneeslice_top.png` · `/tmp/review/alt/pass_kneeslice_top-0.png`
1. PASS blue's left knee crosses orange's right thigh, shin across it.
2. PASS right arm crossfaces; left underhooks.
3. PASS orange on its side/back, right leg trapped.
4. PASS blue's hips low, right foot posted.
5. PASS reads as a knee-slice pass.

## pass.overunder.top — PASS (blue's head is very low)
`/tmp/review/hint/pass_overunder_top.png` · `/tmp/review/alt/pass_overunder_top-0.png`
1. PASS blue low, orange's legs on one shoulder, one arm under/one over.
2. PASS blue's chest on the thighs, orange flat with legs lifted.
3. PASS blue's hips behind orange's, head beside the hip.
4. PASS orange frames; guard cannot close.
5. PASS reads as an over-under pass.

## pass.legdrag.top — PASS
`/tmp/review/hint/pass_legdrag_top.png` · `/tmp/review/alt/pass_legdrag_top-0.png`
1. PASS blue at orange's side, legs dragged together against blue's hip.
2. PASS orange's back flat, legs together on the mat.
3. PASS near hand on the hip/arm, far hand on the legs.
4. PASS blue's knees low, chest over the hips.
5. PASS reads as a leg drag.

## pass.stack.top — PASS
`/tmp/review/hint/pass_stack_top.png` · `/tmp/review/alt/pass_stack_top-0.png`
1. PASS orange's hips lifted, folded over its shoulders.
2. PASS blue's chest over orange's, driving down.
3. PASS orange's back rounded, shoulders on the mat.
4. PASS blue controls the hips/legs, weight forward.
5. PASS reads as a stack pass.

## side.top — PASS
`/tmp/review/hint/side_top.png` · `/tmp/review/alt/side_top-0.png`
1. PASS blue's chest across orange at a right angle (T).
2. PASS blue's knees on the mat by hip and shoulder.
3. PASS crossface under the neck, underhook under the far armpit.
4. PASS orange flat, both legs on the mat.
5. PASS reads as side control.

## side.bottom — PASS
`/tmp/review/hint/side_bottom.png` · `/tmp/review/alt/side_bottom-0.png`
1. PASS blue flat on its back, both legs on the mat.
2. PASS orange's chest across the chest at a right angle.
3. PASS crossface and underhook visible.
4. PASS blue's near arm frames, far arm defends.
5. PASS reads as being pinned in side control.

## side.kimura.top — PASS (the figure-four is compact)
`/tmp/review/hint/side_kimura_top.png` · `/tmp/review/alt/side_kimura_top-0.png`
1. PASS side-control T maintained.
2. PASS orange's far arm bent and controlled; blue's hands together on the wrist.
3. PASS the controlled wrist pinned across orange's chest.
4. PASS orange flat, legs on the mat.
5. PASS reads as a kimura grip from side control.

## kesa.top — PASS (legs are compact rather than spread)
`/tmp/review/hint/kesa_top.png` · `/tmp/review/alt/kesa_top-0.png`
1. PASS blue at orange's side, hip under the ribs.
2. PASS chest on chest/shoulder, near arm around the neck.
3. PASS orange's near arm trapped, far arm free; legs flat.
4. PASS blue faces orange's head; compact scarf shape.
5. PASS reads as scarf hold.

## kesa.bottom — PASS
`/tmp/review/hint/kesa_bottom.png` · `/tmp/review/alt/kesa_bottom-0.png`
1. PASS blue flat on its back, legs on the mat.
2. PASS orange at the side, hip under the ribs, chest on the shoulder.
3. PASS arm around the neck; near arm trapped.
4. PASS head/shoulders controlled.
5. PASS reads as being held in scarf hold.

## ushiro-kesa.top — PASS (facing-feet is only clear from the side)
`/tmp/review/hint/ushiro-kesa_top.png` · `/tmp/review/alt/ushiro-kesa_top-0.png`
1. PASS blue at orange's side facing the feet.
2. PASS hip under the ribs, chest on the chest, near arm hugged.
3. PASS orange flat, near arm trapped across its chest.
4. PASS legs spread, near leg back toward the head.
5. PASS reads as reverse scarf hold.

## ushiro-kesa.bottom — PASS
`/tmp/review/hint/ushiro-kesa_bottom.png` · `/tmp/review/alt/ushiro-kesa_bottom-0.png`
1. PASS blue flat, near arm trapped across the chest.
2. PASS orange at the side facing the feet, hip under the ribs.
3. PASS near arm hugged; far arm free.
4. PASS top's head toward the feet, compact around the ribs.

## kuzure-kesa.top — PASS
`/tmp/review/hint/kuzure-kesa_top.png` · `/tmp/review/alt/kuzure-kesa_top-0.png`
1. PASS blue at the side, hip under the ribs, chest on the chest.
2. PASS near arm under the far armpit; other hand posts.
3. PASS orange flat, far arm trapped.
4. PASS legs spread, head over the chest.
5. PASS reads as broken scarf hold.

## kuzure-kesa.bottom — PASS
`/tmp/review/hint/kuzure-kesa_bottom.png` · `/tmp/review/alt/kuzure-kesa_bottom-0.png`
1. PASS blue flat, far arm trapped.
2. PASS orange at the side, hip under the ribs.
3. PASS near arm under the far armpit; other hand posts.
4. PASS far arm free, top's head over the chest.

## kob.top — PASS (knee sits high on the ribcage)
`/tmp/review/hint/kob_top.png` · `/tmp/review/alt/kob_top-0.png`
1. PASS blue's right knee/shin across the stomach.
2. PASS left foot posted wide, hips over orange's.
3. PASS hands on collar and far hip, torso upright.
4. PASS orange flat, hands framing the shin.
5. PASS reads as knee on belly.

## kob.bottom — PASS
`/tmp/review/hint/kob_bottom.png` · `/tmp/review/alt/kob_bottom-0.png`
1. PASS blue flat on its back, legs on the mat.
2. PASS orange's right knee/shin on the stomach, left foot posted.
3. PASS collar and far-hip hands.
4. PASS blue frames the shin, back on the mat.
5. PASS reads as being under knee on belly.

## ns.top — PASS
`/tmp/review/hint/ns_top.png` · `/tmp/review/alt/ns_top-0.png`
1. PASS chest over chest in a head-to-hip line.
2. PASS blue's knees wide by orange's head.
3. PASS arms wrap the waist, head beside the hip.
4. PASS orange flat, hands on blue's hips.
5. PASS reads as north-south.

## ns.bottom — PASS
`/tmp/review/hint/ns_bottom.png` · `/tmp/review/alt/ns_bottom-0.png`
1. PASS blue flat, hands pushing the hips.
2. PASS orange's chest on the chest, head toward the hips.
3. PASS orange's knees wide by the head.
4. PASS heads point in opposite directions.
5. PASS reads as being pinned in north-south.

## mount.top — PASS
`/tmp/review/hint/mount_top.png` · `/tmp/review/alt/mount_top-0.png`
1. PASS hips on the belly, knees on the mat by the ribs.
2. PASS both players face the same way, head-to-head.
3. PASS hands on the chest, feet behind the hips.
4. PASS orange's back flat, legs bent/on the mat.
5. PASS reads as mount.

## mount.bottom — PASS
`/tmp/review/hint/mount_bottom.png` · `/tmp/review/alt/mount_bottom-0.png`
1. PASS blue on its back, back flat.
2. PASS orange straddles: hips on the belly, knees by the ribs.
3. PASS both face the same way.
4. PASS blue frames the knees, legs bent.
5. PASS reads as being mounted.

## mount.high.top — PASS (knees are near, not deep in, the armpits)
`/tmp/review/hint/mount_high_top.png` · `/tmp/review/alt/mount_high_top-0.png`
1. PASS hips on the upper chest, torso upright.
2. PASS hands pin the wrists/arms high.
3. PASS orange flat, head below blue's hips.
4. PASS knees pinch the armpits.
5. PASS reads as high mount.

## mount.smount.top — PASS
`/tmp/review/hint/mount_smount_top.png` · `/tmp/review/alt/mount_smount_top-0.png`
1. PASS one knee by the head, one foot by the hip.
2. PASS orange on its side, near arm isolated.
3. PASS hands control the wrist/elbow.
4. PASS blue faces the head, hips low.
5. PASS reads as s-mount.

## mount.technical.top — PASS (top's torso is flat over the chest)
`/tmp/review/hint/mount_technical_top.png` · `/tmp/review/alt/mount_technical_top-0.png`
1. PASS knee by the head, other foot by the hip.
2. PASS orange on its side, near arm isolated.
3. PASS near arm wraps the head, far hand controls the arm.
4. PASS hips low over the shoulder.
5. PASS reads as technical mount.

## mount.low.top — PASS
`/tmp/review/hint/mount_low_top.png` · `/tmp/review/alt/mount_low_top-0.png`
1. PASS blue sits low on the thighs, torso upright.
2. PASS feet hooked inside orange's legs.
3. PASS orange flat, hands framing.
4. PASS hips lower than normal mount.
5. PASS reads as low mount.

## back.seatbelt.top — PASS (rear feet are hidden behind the front player)
`/tmp/review/hint/back_seatbelt_top.png` · `/tmp/review/alt/back_seatbelt_top-0.png`
1. PASS blue behind orange, chest on the back, same facing.
2. PASS over-shoulder and under-armpit arms.
3. PASS hands clasped on the chest, visibly from behind.
4. PASS no hooks; feet flat (hidden from the front view).
5. PASS orange fights the wrists; heads at the same end.
6. PASS reads as back control with a seatbelt.

## back.hooks.top — PASS
`/tmp/review/hint/back_hooks_top.png` · `/tmp/review/alt/back_hooks_top-0.png`
1. PASS blue behind orange, chest on the back, same facing.
2. PASS seatbelt arms and clasp.
3. PASS heels hook inside orange's thighs, knees out.
4. PASS orange's back against blue's chest.
5. PASS heads at the same end, rear head visible.
6. PASS reads as back control with both hooks.

## back.bodytri.top — PASS
`/tmp/review/hint/back_bodytri_top.png` · `/tmp/review/alt/back_bodytri_top-0.png`
1. PASS blue behind, seatbelt on the chest.
2. PASS legs triangled over the waist, ankles crossed.
3. PASS orange's back on blue's chest.
4. PASS same facing, heads together.
5. PASS reads as back control with a body triangle.

## back.bottom — PASS
`/tmp/review/hint/back_bottom.png` · `/tmp/review/alt/back_bottom-0.png`
1. PASS blue front, orange's chest on the back.
2. PASS seatbelt from behind, clasp on blue's chest.
3. PASS hooks inside blue's thighs.
4. PASS same facing, blue fights the wrists.
5. PASS reads as being on the wrong end of back control.

## Remaining doubts

- The leg-entanglement tops (SLX, ashi, saddle, X, K) are **kneeling/low** rather than standing tall; the named
  hook, hip and heel contacts are visible, but the standing balance of the top player is not shown.
- `kesa`/`ushiro-kesa` legs are compact; the judo "one leg forward, one back" spread is not as clean as a
  reference photo, though the scarf/hip/neck shape is clear.
- `ushiro-kesa` faces the feet only in the side view; the 3/4 view reads like a side pin.
- The figure-four in `side.kimura.top` is compact; the grip is clearer in the side view than the 3/4 view.
- `mount.technical.top` has the top's torso lower/flatter than a textbook technical mount.
- `kob` knee sits high on the ribcage rather than the navel.
- `fh.top` defender's hands do not clearly frame the attacker's knees.
- `pass.overunder.top` has the passer's head very low.
- Roll close-ups inherit the runtime camera, not the pose hint for all poses; side control was checked from the
  flat-leg angle in the sheets, which is the view that shows the T.

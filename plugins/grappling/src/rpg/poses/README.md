# Pose library and 3D figures

Everything here is **seed content** (`source: "seed"`, AI-authored, unverified). It is a teaching aid for positions, not
a technique reference: check it with your coach.

## What lives where

| File | Purpose |
| --- | --- |
| `rig.ts` | The figure's skeleton as data: joint hierarchy, bone lengths, rotation conventions, anatomical limits, defaults, clamp helpers. No three.js. |
| `resolve.ts` | Pose id resolution (`matchPoseId`), independent of the data. |
| `ids.ts` | **Generated.** Every pose id. The only pose file in the plugin's initial bundle (`hasPose`). |
| `positions.ts`, `keyframes.ts` | **Generated.** The pose data: one pose per graph position and the transition keyframes. Loaded lazily with the viewer. |
| `index.ts` | `POSES`, `resolvePose(id, userPoses?)`. |
| `contacts.ts` | Contacts as data: named body-part connections for every hub, used by the pose build, the 5 cm test and the beat grip lock. |
| `author/` | The authoring tool: specs (`author/specs/*.ts`), IK (`author/solve.ts`), joint-position refinement (`author/refine.ts`), the realistic GLB evaluator (`author/realRig.ts`), contact fitting (`author/contactSolve.ts`) and the generator (`author/build.ts`). Dev only, never bundled. |

Edit the specs, then regenerate: `npm run poses:build`. The build solves each pose on the data rig, refines explicit joint
targets, then fits every named contact on the **realistic Quaternius GLB** (`assets/models/quaternius-fighter.glb`, the same
body as Roll). It fails on joints beyond their limits or a contact outside 5 cm surface gap. Render the realistic contact
sheet with `node src/three/roll/dev/sheet.mjs --positions --out docs/3d-poses-real.png --cols 6 --w 380 --h 340`; the old
mannequin sheet is `node src/three/dev/render.mjs --all --out docs/3d-poses.png`.

## Conventions

World frame: metres, y up, the mat is y = 0, the fight runs along z. The learner (`you`, blue) is the player named by the
position id (`closed.bottom` = you are on the bottom), `them` (orange) is the opponent. A figure at rest faces +z with its
left side at +x. `FigurePose` = pelvis `position`, root `rotation` `[pitch, yaw, roll]` (three.js Euler `YXZ`, degrees) and joint
values. Ball joints are `[flex, side, twist]` in degrees with natural signs (positive = forward / away from the body /
outward), hinges (elbow, knee) are one number (flexion). Unset joints keep the defaults in `rig.ts`. The exact meaning of every
sign is documented at the top of `rig.ts`.

Joint names follow mannequin.js (`torso`, `neck`, `head`, `l_arm`, `l_elbow`, `l_wrist`, `l_leg`, `l_knee`, `l_ankle` and the
`r_` twins) plus a `chest` joint. The figure is our own rig rendered with three.js; mannequin.js is not used (see
`THIRD-PARTY.md`).

## Id resolution

`show("sit.closed.bottom.posture-broken")` looks for, in order: a user override with that exact id → a built-in pose with that
id → the situation's position (`sit.` and trailing slug segments stripped: `closed.bottom`) → the first pose of the same hub
(`closed.*`) → `stand.neutral`. `hasPose` is true for the exact and position matches only.

## Positions

All 58 graph positions have a pose of their own (no position resolves to a hub default or the neutral fallback). The
realistic contact sheet (`docs/3d-poses-real.png`) is the current review: the guard families wrap the waist/hooks, the pins
form the T or scarf shape, north-south is head-to-hip, the mount family sits on the torso, and back control is chest-to-back
with the seatbelt and hooks. The build enforces the hub contacts; free limbs are still an approximation (a hand that cannot
reach its grip target is printed as a warning, not a build failure).

Visual acceptance is separate from the 5 cm contact test. `checklists.ts` holds a 3–6 line visual checklist for every
position, `REVIEW.md` records the pass/fail of each line with its two render paths, and `constraints.ts` holds the
orientation rules (torso angle, facing vectors, hip height, "ankle behind the pelvis", "bottom's back on the mat") that
run in the build and in `tests/three-orientation.test.ts`. A pose that keeps every contact while rolling upside-down or
facing the wrong way fails those tests.

## Keyframes (`kf.<move>.<n>`)

For `Option.keyframes` / `show(..., { via })`. Each is a complete two-figure pose; roles are the same as in the positions
(`you` = learner).

| Id | Shows |
| --- | --- |
| `kf.double-leg.1` | Level change and penetration step: knee down, arms around both thighs, head at the hip. |
| `kf.double-leg.2` | The finish: opponent lifted off their base and falling backward. |
| `kf.snap-down.1` | Collar tie snap: their head and shoulders pulled below their hips, you stay tall. |
| `kf.guard-pull.1` | Sitting to guard: feet on their hips, hands posted behind you. |
| `kf.hip-bump.1` | Sit-up from closed guard, posted on one hand, wrist controlled. |
| `kf.armbar-mount.1` | Mount with their arm in your control (the mount pose, a start frame). |
| `kf.armbar-mount.2` | Armbar from mount: you have fallen back toward their trapped arm, one leg over the face. |
| `kf.shrimp.1` | Bottom of side control on the side, hips escaped, frame on their hip. |
| `kf.bridge.1` | Bottom of mount, hips driven up, feet planted. |
| `kf.back-take.1` | Riding the turtle: chest glued to their back, seatbelt in, near hook going in. |
| `kf.stand-up.1` | Technical stand-up: one hand posted, one foot planted, hips off the mat. |

## Viewer

`src/three/index.ts` exports `mountFigureScene(container, { signal, editable?, onPoseEdited?, userPoses? })`, `hasPose` and the
`FigureSceneHandle` type (`show`, `setEditable`, `currentPose`, `dispose`). three.js loads on the first mount only.
The viewer renders the same realistic Quaternius GLB as the Roll tab and retargets the pose data onto it. The mannequin
rig stays underneath as the editable data skeleton and the pick proxies; if the GLB cannot load, the mannequin is shown as
the fallback. Editing, when `editable`: click a part to select it (highlighted); drag hands and feet (CCD IK over arm/leg),
any other part swings (Shift: twist about the bone), the pelvis moves on the mat (Shift lifts, Alt tilts), the yellow knob on
the floor ring turns the figure. Everything is clamped to the joint limits. Undo, Redo (Ctrl/Cmd+Z, Shift+Ctrl/Cmd+Z) and Reset (back to the
library pose) are in the toolbar. `onPoseEdited` fires 400 ms after the last change with the full pose (`id` = the id passed
to `show`, `source: "user"`). Camera: drag to orbit, right-drag or Shift-drag to pan, wheel / pinch to zoom, two-finger scroll
on a trackpad orbits, double click re-frames.

/**
 * Sim annotations for the pins region (src/rpg/world/pins/**): side control, the kesa family, knee on belly,
 * north-south and the mount family, from both sides.
 *
 * `counteredBy` is derived from the authored outcomes' `opponentAction` prose, and threat counters from the
 * authored `answers`, so the resolver's idea of what beats a move cannot drift from the world (see
 * pins/helpers.ts). Needs, effects and forces are authored per option.
 *
 * Extra tags used here beyond the shared common list (each is emitted by at least one action in this region):
 * - step-mount      slide/step the knee or leg across into mount, or shift between mount variants
 * - switch-kesa     pivot into or out of a scarf hold (kesa, ushiro, kuzure)
 * - north-south     walk/circle to the head side
 * - knee-on-belly   place or re-place the knee/shin across the belly
 * - side-control    settle back into standard side control
 * - turtle-ride     follow a turn and ride the turtle
 * - elbow-knee      turn the hip and bring elbow and knee together to recover half
 * - gift-wrap       thread the near wrist behind the back (used as a setup tag)
 * - straighten-arm  extend the elbow to escape a shoulder lock's rotation
 * - sit-up          rise from the back/hips to a seated position
 * - shrug-out       shrug the shoulder to the ear / pull the trapped elbow out of a neck line
 * - reset           deliberately release a dead grip and re-settle the pin
 * - wait            hold the position and let the clock/opponent's effort work
 */
import { PINS_SIM } from "./pins/index.ts";

export { PINS_SIM };

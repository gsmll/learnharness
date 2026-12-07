/** Micro-state you arrive in for every side-control situation (top, bottom, kimura trap, americana). */
import { ctl, POINTS, sit, st } from "./helpers.ts";
import type { SituationSim } from "../../types.ts";

const S = sit;

export const SIDE_STATES: SituationSim[] = [
  // ---- top: settled, fights and escapes ---------------------------------------------------------
  S("sit.side.top.settled",
    st(
      { posture: 0.8, base: 0.8, square: 0.9, pressure: 0.9, mobility: 0.6, head: "inside" },
      { posture: 0.15, base: 0.2, square: 0.2, pressure: 0.05, mobility: 0.25, head: "outside" },
      [ctl("you", "crossface", 3, "far"), ctl("you", "head-control", 3), ctl("you", "chest-pressure", 3),
        ctl("you", "near-hip-block", 2), ctl("you", "underhook", 2, "near"), ctl("them", "frame-hip", 1)],
    ), POINTS.sideTop),

  S("sit.side.top.underhook-fight",
    st(
      { posture: 0.6, base: 0.55, square: 0.65, pressure: 0.65, mobility: 0.5, head: "outside" },
      { posture: 0.45, base: 0.55, square: 0.6, pressure: 0.35, mobility: 0.6, head: "inside" },
      [ctl("them", "underhook", 3, "near"), ctl("them", "head-position-inside", 2), ctl("them", "frame-hip", 1),
        ctl("you", "crossface", 1, "far"), ctl("you", "near-hip-block", 1)],
    ), POINTS.sideTop),

  S("sit.side.top.they-framed",
    st(
      { posture: 0.75, base: 0.75, square: 0.85, pressure: 0.8, mobility: 0.55, head: "above" },
      { posture: 0.35, base: 0.35, square: 0.4, pressure: 0.15, mobility: 0.45, head: "outside" },
      [ctl("them", "frame-neck", 2, "near"), ctl("them", "frame-hip", 2, "far"), ctl("them", "inside-position", 2),
        ctl("them", "knee-shield", 1), ctl("you", "crossface", 2, "far"), ctl("you", "chest-pressure", 2),
        ctl("you", "near-hip-block", 1)],
    ), POINTS.sideTop),

  S("sit.side.top.they-shrimping",
    st(
      { posture: 0.7, base: 0.7, square: 0.8, pressure: 0.75, mobility: 0.5, head: "inside" },
      { posture: 0.3, base: 0.3, square: 0.3, pressure: 0.1, mobility: 0.6, head: "outside" },
      [ctl("them", "knee-shield", 1, "near"), ctl("them", "frame-hip", 2, "far"), ctl("them", "inside-position", 1),
        ctl("you", "crossface", 1, "far"), ctl("you", "near-hip-block", 1), ctl("you", "chest-pressure", 2)],
    ), POINTS.sideTop),

  S("sit.side.top.arm-triangle-set",
    st(
      { posture: 0.8, base: 0.8, square: 0.8, pressure: 0.85, mobility: 0.6, head: "inside" },
      { posture: 0.2, base: 0.2, square: 0.25, pressure: 0.05, mobility: 0.3, head: "outside" },
      [ctl("you", "arm-isolated", 3, "near"), ctl("you", "head-control", 3), ctl("you", "chest-pressure", 3),
        ctl("you", "crossface", 2, "far"), ctl("them", "frame-hip", 1)],
    ), POINTS.sideTop),

  // ---- top: the kimura trap and its branches ----------------------------------------------------
  S("sit.side.kimura.top.grip-set",
    st(
      { posture: 0.8, base: 0.8, square: 0.85, pressure: 0.8, mobility: 0.6, head: "inside" },
      { posture: 0.2, base: 0.2, square: 0.25, pressure: 0.05, mobility: 0.3, head: "outside" },
      [ctl("you", "kimura-grip", 3, "far"), ctl("you", "arm-isolated", 2, "far"), ctl("you", "chest-pressure", 3),
        ctl("you", "crossface", 1, "far"), ctl("them", "frame-hip", 1, "near")],
    ), POINTS.sideTop),

  S("sit.side.kimura.top.elbow-bent",
    st(
      { posture: 0.8, base: 0.8, square: 0.85, pressure: 0.85, mobility: 0.6, head: "inside" },
      { posture: 0.2, base: 0.2, square: 0.25, pressure: 0.05, mobility: 0.25, head: "outside" },
      [ctl("you", "kimura-grip", 3, "far"), ctl("you", "arm-isolated", 3, "far"), ctl("you", "chest-pressure", 3),
        ctl("them", "frame-hip", 1, "near")],
    ), POINTS.sideTop),

  S("sit.side.kimura.top.arm-straightens",
    st(
      { posture: 0.8, base: 0.8, square: 0.85, pressure: 0.75, mobility: 0.6, head: "inside" },
      { posture: 0.25, base: 0.25, square: 0.3, pressure: 0.1, mobility: 0.35, head: "outside" },
      [ctl("you", "kimura-grip", 2, "far"), ctl("you", "arm-isolated", 3, "far"), ctl("you", "chest-pressure", 2),
        ctl("you", "near-hip-block", 1)],
    ), POINTS.sideTop),

  S("sit.side.kimura.top.turning-away",
    st(
      { posture: 0.7, base: 0.75, square: 0.8, pressure: 0.7, mobility: 0.65, head: "inside" },
      { posture: 0.2, base: 0.3, square: 0.1, pressure: 0.05, mobility: 0.5, head: "outside" },
      [ctl("you", "kimura-grip", 3, "far"), ctl("you", "arm-isolated", 2, "far"), ctl("you", "chest-pressure", 2)],
    ), POINTS.sideTop),

  S("sit.side.kimura.top.turning-in",
    st(
      { posture: 0.7, base: 0.7, square: 0.75, pressure: 0.7, mobility: 0.7, head: "inside" },
      { posture: 0.35, base: 0.4, square: 0.7, pressure: 0.2, mobility: 0.6, head: "outside" },
      [ctl("you", "kimura-grip", 3, "far"), ctl("you", "arm-isolated", 1, "far"), ctl("you", "chest-pressure", 2),
        ctl("them", "frame-hip", 1)],
    ), POINTS.sideTop),

  S("sit.side.kimura.top.shrimping",
    st(
      { posture: 0.65, base: 0.65, square: 0.75, pressure: 0.6, mobility: 0.75, head: "inside" },
      { posture: 0.3, base: 0.4, square: 0.25, pressure: 0.1, mobility: 0.8, head: "outside" },
      [ctl("you", "kimura-grip", 3, "far"), ctl("you", "arm-isolated", 2, "far"), ctl("them", "knee-shield", 1, "near")],
    ), POINTS.sideTop),

  S("sit.side.kimura.top.wrist-pinned",
    st(
      { posture: 0.8, base: 0.8, square: 0.85, pressure: 0.85, mobility: 0.55, head: "inside" },
      { posture: 0.2, base: 0.2, square: 0.25, pressure: 0.05, mobility: 0.25, head: "outside" },
      [ctl("you", "arm-isolated", 3, "far"), ctl("you", "figure-four", 2, "far"), ctl("you", "chest-pressure", 3),
        ctl("them", "frame-hip", 1)],
    ), POINTS.sideTop),

  S("sit.side.kimura.top.arms-locked",
    st(
      { posture: 0.7, base: 0.75, square: 0.8, pressure: 0.75, mobility: 0.6, head: "inside" },
      { posture: 0.3, base: 0.4, square: 0.45, pressure: 0.15, mobility: 0.45, head: "outside" },
      [ctl("you", "kimura-grip", 2, "far"), ctl("you", "arm-isolated", 1, "far"), ctl("you", "chest-pressure", 2),
        ctl("them", "inside-position", 1), ctl("them", "frame-hip", 1)],
    ), POINTS.sideTop),

  // ---- top: taps --------------------------------------------------------------------------------
  S("sit.side.top.tap-arm-triangle-side",
    st({ posture: 0.85, base: 0.8, square: 0.8, pressure: 0.9, mobility: 0.5, head: "inside" },
      { posture: 0.1, base: 0.1, square: 0.2, pressure: 0, mobility: 0.1, head: "outside" },
      [ctl("you", "head-control", 3), ctl("you", "arm-isolated", 3, "near"), ctl("you", "chest-pressure", 3)]),
    POINTS.tapTop),
  S("sit.side.kimura.top.tap-kimura",
    st({ posture: 0.85, base: 0.8, square: 0.85, pressure: 0.85, mobility: 0.5, head: "inside" },
      { posture: 0.1, base: 0.1, square: 0.15, pressure: 0, mobility: 0.05, head: "outside" },
      [ctl("you", "kimura-grip", 3, "far"), ctl("you", "arm-isolated", 3, "far"), ctl("you", "chest-pressure", 3)]),
    POINTS.tapTop),
  S("sit.side.kimura.top.tap-armbar",
    st({ posture: 0.85, base: 0.8, square: 0.8, pressure: 0.85, mobility: 0.5, head: "inside" },
      { posture: 0.1, base: 0.1, square: 0.2, pressure: 0, mobility: 0.05, head: "outside" },
      [ctl("you", "arm-isolated", 3, "far"), ctl("you", "armbar-fulcrum", 2, "far"), ctl("you", "chest-pressure", 2)]),
    POINTS.tapTop),
  S("sit.side.kimura.top.tap-americana",
    st({ posture: 0.85, base: 0.8, square: 0.85, pressure: 0.85, mobility: 0.5, head: "inside" },
      { posture: 0.1, base: 0.1, square: 0.15, pressure: 0, mobility: 0.05, head: "outside" },
      [ctl("you", "arm-isolated", 3, "far"), ctl("you", "figure-four", 3, "far"), ctl("you", "chest-pressure", 3)]),
    POINTS.tapTop),

  // ---- bottom: the survival ladder --------------------------------------------------------------
  S("sit.side.bottom.flat",
    st(
      { posture: 0.15, base: 0.1, square: 0.25, pressure: 0.05, mobility: 0.2, head: "outside" },
      { posture: 0.8, base: 0.75, square: 0.9, pressure: 0.9, mobility: 0.6, head: "above" },
      [ctl("them", "crossface", 3, "far"), ctl("them", "head-control", 3), ctl("them", "chest-pressure", 3),
        ctl("them", "near-hip-block", 2), ctl("them", "underhook", 2, "near")],
    ), POINTS.sideBottom),

  S("sit.side.bottom.framed",
    st(
      { posture: 0.35, base: 0.3, square: 0.4, pressure: 0.1, mobility: 0.4, head: "outside" },
      { posture: 0.8, base: 0.75, square: 0.85, pressure: 0.8, mobility: 0.6, head: "above" },
      [ctl("you", "frame-neck", 2, "near"), ctl("you", "frame-hip", 2, "far"), ctl("you", "elbow-knee-connection", 1),
        ctl("them", "crossface", 2, "far"), ctl("them", "chest-pressure", 2), ctl("them", "near-hip-block", 2)],
    ), POINTS.sideBottom),

  S("sit.side.bottom.underhook-in",
    st(
      { posture: 0.4, base: 0.35, square: 0.5, pressure: 0.15, mobility: 0.5, head: "inside" },
      { posture: 0.75, base: 0.7, square: 0.8, pressure: 0.7, mobility: 0.55, head: "above" },
      [ctl("you", "underhook", 3, "near"), ctl("you", "head-position-inside", 1),
        ctl("them", "crossface", 2, "far"), ctl("them", "chest-pressure", 2), ctl("them", "near-hip-block", 2)],
    ), POINTS.sideBottom),

  S("sit.side.bottom.hips-turned",
    st(
      { posture: 0.45, base: 0.4, square: 0.5, pressure: 0.2, mobility: 0.6, head: "outside" },
      { posture: 0.75, base: 0.7, square: 0.7, pressure: 0.6, mobility: 0.55, head: "above" },
      [ctl("you", "knee-shield", 2, "near"), ctl("you", "frame-neck", 1, "near"), ctl("you", "frame-hip", 2, "far"),
        ctl("them", "crossface", 2, "far"), ctl("them", "chest-pressure", 2), ctl("them", "near-hip-block", 1)],
    ), POINTS.sideBottom),

  S("sit.side.bottom.kimura-trapped",
    st(
      { posture: 0.2, base: 0.2, square: 0.3, pressure: 0.05, mobility: 0.3, head: "outside" },
      { posture: 0.8, base: 0.7, square: 0.85, pressure: 0.8, mobility: 0.55, head: "above" },
      [ctl("them", "kimura-grip", 3, "far"), ctl("them", "arm-isolated", 3, "far"), ctl("them", "chest-pressure", 3),
        ctl("them", "crossface", 2, "far"), ctl("you", "inside-position", 1)],
    ), POINTS.sideBottom),

  S("sit.side.bottom.arm-triangle-threat",
    st(
      { posture: 0.2, base: 0.2, square: 0.3, pressure: 0.05, mobility: 0.3, head: "outside" },
      { posture: 0.8, base: 0.75, square: 0.85, pressure: 0.85, mobility: 0.55, head: "above" },
      [ctl("them", "arm-isolated", 3, "near"), ctl("them", "head-control", 3), ctl("them", "chest-pressure", 3),
        ctl("them", "crossface", 2, "far"), ctl("you", "inside-position", 1)],
    ), POINTS.sideBottom),

  S("sit.side.bottom.americana-threat",
    st(
      { posture: 0.25, base: 0.2, square: 0.3, pressure: 0.05, mobility: 0.3, head: "outside" },
      { posture: 0.8, base: 0.75, square: 0.85, pressure: 0.85, mobility: 0.55, head: "above" },
      [ctl("them", "arm-isolated", 3, "far"), ctl("them", "figure-four", 2, "far"), ctl("them", "chest-pressure", 3),
        ctl("them", "crossface", 2, "far")],
    ), POINTS.sideBottom),

  S("sit.side.bottom.ns-walking",
    st(
      { posture: 0.2, base: 0.2, square: 0.3, pressure: 0.05, mobility: 0.3, head: "outside" },
      { posture: 0.75, base: 0.7, square: 0.8, pressure: 0.75, mobility: 0.6, head: "above" },
      [ctl("them", "head-control", 3), ctl("them", "crossface", 2, "far"), ctl("them", "chest-pressure", 2),
        ctl("you", "frame-hip", 1, "far")],
    ), POINTS.sideBottom),

  // ---- bottom: buggy choke ----------------------------------------------------------------------
  S("sit.side.bottom.buggy",
    st(
      { posture: 0.2, base: 0.25, square: 0.45, pressure: 0.2, mobility: 0.35, head: "below" },
      { posture: 0.5, base: 0.5, square: 0.45, pressure: 0.55, mobility: 0.3, head: "below" },
      [ctl("you", "triangle-lock", 2), ctl("you", "inside-position", 1),
        ctl("them", "crossface", 1, "far"), ctl("them", "near-hip-block", 1)],
    ), POINTS.sideBottom),

  // ---- bottom: taps -----------------------------------------------------------------------------
  S("sit.side.bottom.tapped-kimura",
    st({ posture: 0.1, base: 0.05, square: 0.15, pressure: 0, mobility: 0.05, head: "outside" },
      { posture: 0.8, base: 0.75, square: 0.85, pressure: 0.85, mobility: 0.5, head: "above" },
      [ctl("them", "kimura-grip", 3, "far"), ctl("them", "arm-isolated", 3, "far"), ctl("them", "chest-pressure", 3)]),
    POINTS.tapBottom),
  S("sit.side.bottom.tapped-arm-triangle-side",
    st({ posture: 0.1, base: 0.05, square: 0.15, pressure: 0, mobility: 0.05, head: "outside" },
      { posture: 0.8, base: 0.75, square: 0.85, pressure: 0.9, mobility: 0.5, head: "above" },
      [ctl("them", "head-control", 3), ctl("them", "arm-isolated", 3, "near"), ctl("them", "chest-pressure", 3)]),
    POINTS.tapBottom),
  S("sit.side.bottom.tapped-armbar-side",
    st({ posture: 0.1, base: 0.05, square: 0.15, pressure: 0, mobility: 0.05, head: "outside" },
      { posture: 0.8, base: 0.75, square: 0.8, pressure: 0.85, mobility: 0.5, head: "above" },
      [ctl("them", "arm-isolated", 3, "far"), ctl("them", "armbar-fulcrum", 2, "far"), ctl("them", "chest-pressure", 2)]),
    POINTS.tapBottom),
  S("sit.side.bottom.tapped-americana-side",
    st({ posture: 0.1, base: 0.05, square: 0.15, pressure: 0, mobility: 0.05, head: "outside" },
      { posture: 0.8, base: 0.75, square: 0.85, pressure: 0.85, mobility: 0.5, head: "above" },
      [ctl("them", "arm-isolated", 3, "far"), ctl("them", "figure-four", 3, "far"), ctl("them", "chest-pressure", 3)]),
    POINTS.tapBottom),
  S("sit.side.bottom.tap-buggy",
    st({ posture: 0.25, base: 0.3, square: 0.5, pressure: 0.35, mobility: 0.3, head: "below" },
      { posture: 0.15, base: 0.1, square: 0.2, pressure: 0, mobility: 0.05, head: "below" },
      [ctl("you", "triangle-lock", 3), ctl("you", "inside-position", 2), ctl("you", "chest-pressure", 2)]),
    POINTS.tapTop),
];

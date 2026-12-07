/** Micro-state for the mount family: square, high, S, technical and low mount, both sides, and taps. */
import { ctl, POINTS, sit, st } from "./helpers.ts";
import type { SituationSim } from "../../types.ts";

const S = sit;

export const MOUNT_STATES: SituationSim[] = [
  // ---- top: square mount -----------------------------------------------------------------------
  S("sit.mount.top.settled",
    st(
      { posture: 0.8, base: 0.8, square: 0.85, pressure: 0.8, mobility: 0.7, head: "above" },
      { posture: 0.1, base: 0.2, square: 0.3, pressure: 0.02, mobility: 0.2, head: "below" },
      [ctl("you", "mount-base", 3), ctl("you", "head-control", 2), ctl("you", "wrist-tie", 1),
        ctl("them", "frame-hip", 1)],
    ), POINTS.mountTop),
  S("sit.mount.top.gift-wrap",
    st(
      { posture: 0.8, base: 0.8, square: 0.85, pressure: 0.8, mobility: 0.65, head: "above" },
      { posture: 0.1, base: 0.2, square: 0.2, pressure: 0.02, mobility: 0.15, head: "below" },
      [ctl("you", "mount-base", 3), ctl("you", "arm-isolated", 3, "near"), ctl("you", "head-control", 2)],
    ), POINTS.mountTop),
  S("sit.mount.top.they-framing",
    st(
      { posture: 0.75, base: 0.7, square: 0.8, pressure: 0.7, mobility: 0.7, head: "above" },
      { posture: 0.2, base: 0.3, square: 0.4, pressure: 0.05, mobility: 0.4, head: "below" },
      [ctl("them", "frame-hip", 2), ctl("them", "inside-position", 1), ctl("you", "mount-base", 2),
        ctl("you", "head-control", 2)],
    ), POINTS.mountTop),
  S("sit.mount.top.they-bridging",
    st(
      { posture: 0.65, base: 0.6, square: 0.75, pressure: 0.65, mobility: 0.75, head: "above" },
      { posture: 0.25, base: 0.7, square: 0.4, pressure: 0.1, mobility: 0.6, head: "below" },
      [ctl("you", "mount-base", 1), ctl("you", "head-control", 2), ctl("you", "wrist-tie", 1),
        ctl("them", "inside-position", 1)],
    ), POINTS.mountTop),
  S("sit.mount.top.they-turning",
    st(
      { posture: 0.7, base: 0.7, square: 0.75, pressure: 0.7, mobility: 0.7, head: "above" },
      { posture: 0.25, base: 0.35, square: 0.1, pressure: 0.05, mobility: 0.5, head: "below" },
      [ctl("you", "mount-base", 2), ctl("you", "head-control", 2), ctl("them", "inside-position", 1)],
    ), POINTS.mountTop),

  // ---- top: high mount -------------------------------------------------------------------------
  S("sit.mount.high.top.settled",
    st(
      { posture: 0.8, base: 0.8, square: 0.85, pressure: 0.85, mobility: 0.65, head: "above" },
      { posture: 0.05, base: 0.15, square: 0.3, pressure: 0.01, mobility: 0.1, head: "below" },
      [ctl("you", "mount-base", 3), ctl("you", "arm-isolated", 2, "near"), ctl("you", "head-control", 2)],
    ), POINTS.mountTop),
  S("sit.mount.high.top.arm-isolated",
    st(
      { posture: 0.8, base: 0.8, square: 0.85, pressure: 0.85, mobility: 0.6, head: "above" },
      { posture: 0.05, base: 0.15, square: 0.25, pressure: 0.01, mobility: 0.1, head: "below" },
      [ctl("you", "mount-base", 3), ctl("you", "arm-isolated", 3, "near"), ctl("you", "head-control", 2)],
    ), POINTS.mountTop),

  // ---- top: S-mount ----------------------------------------------------------------------------
  S("sit.mount.smount.top.settled",
    st(
      { posture: 0.8, base: 0.75, square: 0.85, pressure: 0.8, mobility: 0.6, head: "above" },
      { posture: 0.05, base: 0.15, square: 0.25, pressure: 0.01, mobility: 0.1, head: "below" },
      [ctl("you", "mount-base", 3), ctl("you", "arm-isolated", 2, "far"), ctl("you", "armbar-fulcrum", 1, "far")],
    ), POINTS.mountTop),
  S("sit.mount.smount.top.arm-isolated",
    st(
      { posture: 0.8, base: 0.75, square: 0.85, pressure: 0.8, mobility: 0.6, head: "above" },
      { posture: 0.05, base: 0.15, square: 0.25, pressure: 0.01, mobility: 0.1, head: "below" },
      [ctl("you", "mount-base", 2), ctl("you", "arm-isolated", 3, "far"), ctl("you", "armbar-fulcrum", 2, "far")],
    ), POINTS.mountTop),

  // ---- top: technical mount --------------------------------------------------------------------
  S("sit.mount.technical.top.settled",
    st(
      { posture: 0.75, base: 0.75, square: 0.75, pressure: 0.75, mobility: 0.65, head: "above" },
      { posture: 0.15, base: 0.2, square: 0.55, pressure: 0.02, mobility: 0.2, head: "below" },
      [ctl("you", "mount-base", 2), ctl("you", "head-control", 2), ctl("you", "underhook", 1, "near")],
    ), POINTS.mountTop),
  S("sit.mount.technical.top.they-turn-away",
    st(
      { posture: 0.7, base: 0.7, square: 0.7, pressure: 0.7, mobility: 0.65, head: "above" },
      { posture: 0.2, base: 0.3, square: 0.1, pressure: 0.03, mobility: 0.35, head: "below" },
      [ctl("you", "mount-base", 2), ctl("you", "head-control", 1), ctl("them", "inside-position", 1)],
    ), POINTS.mountTop),

  // ---- top: low mount --------------------------------------------------------------------------
  S("sit.mount.low.top.settled",
    st(
      { posture: 0.75, base: 0.8, square: 0.8, pressure: 0.8, mobility: 0.6, head: "above" },
      { posture: 0.1, base: 0.15, square: 0.35, pressure: 0.02, mobility: 0.15, head: "below" },
      [ctl("you", "mount-base", 2), ctl("you", "chest-pressure", 1), ctl("you", "wrist-tie", 1)],
    ), POINTS.mountTop),
  S("sit.mount.low.top.they-turn",
    st(
      { posture: 0.7, base: 0.7, square: 0.75, pressure: 0.7, mobility: 0.65, head: "above" },
      { posture: 0.15, base: 0.25, square: 0.2, pressure: 0.03, mobility: 0.4, head: "below" },
      [ctl("you", "mount-base", 1), ctl("you", "chest-pressure", 1), ctl("them", "inside-position", 1)],
    ), POINTS.mountTop),

  // ---- top: attack sets ------------------------------------------------------------------------
  S("sit.mount.top.americana-set",
    st(
      { posture: 0.8, base: 0.8, square: 0.85, pressure: 0.8, mobility: 0.65, head: "above" },
      { posture: 0.05, base: 0.2, square: 0.4, pressure: 0.01, mobility: 0.15, head: "below" },
      [ctl("you", "mount-base", 2), ctl("you", "arm-isolated", 3, "far"), ctl("you", "figure-four", 2, "far")],
    ), POINTS.mountTop),
  S("sit.mount.top.arm-triangle-set",
    st(
      { posture: 0.8, base: 0.8, square: 0.85, pressure: 0.85, mobility: 0.6, head: "above" },
      { posture: 0.05, base: 0.2, square: 0.4, pressure: 0.01, mobility: 0.15, head: "below" },
      [ctl("you", "mount-base", 2), ctl("you", "arm-isolated", 3, "near"), ctl("you", "head-control", 3)],
    ), POINTS.mountTop),
  S("sit.mount.top.kimura-grip",
    st(
      { posture: 0.8, base: 0.8, square: 0.85, pressure: 0.8, mobility: 0.65, head: "above" },
      { posture: 0.1, base: 0.2, square: 0.3, pressure: 0.02, mobility: 0.2, head: "below" },
      [ctl("you", "mount-base", 2), ctl("you", "kimura-grip", 3, "far"), ctl("you", "arm-isolated", 2, "far")],
    ), POINTS.mountTop),
  S("sit.mount.top.kimura-bent",
    st(
      { posture: 0.8, base: 0.8, square: 0.85, pressure: 0.8, mobility: 0.65, head: "above" },
      { posture: 0.1, base: 0.2, square: 0.3, pressure: 0.02, mobility: 0.2, head: "below" },
      [ctl("you", "mount-base", 2), ctl("you", "kimura-grip", 3, "far"), ctl("you", "arm-isolated", 3, "far"),
        ctl("them", "inside-position", 1)],
    ), POINTS.mountTop),
  S("sit.mount.top.kimura-straight",
    st(
      { posture: 0.8, base: 0.8, square: 0.85, pressure: 0.75, mobility: 0.65, head: "above" },
      { posture: 0.1, base: 0.25, square: 0.3, pressure: 0.02, mobility: 0.25, head: "below" },
      [ctl("you", "mount-base", 2), ctl("you", "kimura-grip", 2, "far"), ctl("you", "arm-isolated", 3, "far")],
    ), POINTS.mountTop),

  // ---- top: taps -------------------------------------------------------------------------------
  S("sit.mount.top.tap-armbar-mount",
    st({ posture: 0.8, base: 0.8, square: 0.85, pressure: 0.85, mobility: 0.5, head: "above" },
      { posture: 0.05, base: 0.05, square: 0.2, pressure: 0, mobility: 0.05, head: "below" },
      [ctl("you", "arm-isolated", 3, "near"), ctl("you", "armbar-fulcrum", 3, "near"), ctl("you", "mount-base", 2)]),
    POINTS.tapTop),
  S("sit.mount.top.tap-arm-triangle-mount",
    st({ posture: 0.8, base: 0.8, square: 0.85, pressure: 0.9, mobility: 0.5, head: "above" },
      { posture: 0.05, base: 0.05, square: 0.2, pressure: 0, mobility: 0.05, head: "below" },
      [ctl("you", "arm-isolated", 3, "near"), ctl("you", "head-control", 3), ctl("you", "mount-base", 2)]),
    POINTS.tapTop),
  S("sit.mount.top.tap-americana-mount",
    st({ posture: 0.8, base: 0.8, square: 0.85, pressure: 0.85, mobility: 0.5, head: "above" },
      { posture: 0.05, base: 0.05, square: 0.2, pressure: 0, mobility: 0.05, head: "below" },
      [ctl("you", "arm-isolated", 3, "far"), ctl("you", "figure-four", 3, "far"), ctl("you", "mount-base", 2)]),
    POINTS.tapTop),
  S("sit.mount.top.tap-kimura-mount",
    st({ posture: 0.8, base: 0.8, square: 0.85, pressure: 0.85, mobility: 0.5, head: "above" },
      { posture: 0.05, base: 0.05, square: 0.2, pressure: 0, mobility: 0.05, head: "below" },
      [ctl("you", "kimura-grip", 3, "far"), ctl("you", "arm-isolated", 3, "far"), ctl("you", "mount-base", 2)]),
    POINTS.tapTop),
  S("sit.mount.top.tap-ezekiel-mount",
    st({ posture: 0.8, base: 0.8, square: 0.85, pressure: 0.9, mobility: 0.5, head: "above" },
      { posture: 0.05, base: 0.05, square: 0.2, pressure: 0, mobility: 0.05, head: "below" },
      [ctl("you", "head-control", 3), ctl("you", "guillotine-grip", 3), ctl("you", "mount-base", 2)]),
    POINTS.tapTop),
  S("sit.mount.smount.top.tap-armbar-mount",
    st({ posture: 0.8, base: 0.75, square: 0.85, pressure: 0.85, mobility: 0.5, head: "above" },
      { posture: 0.05, base: 0.05, square: 0.2, pressure: 0, mobility: 0.05, head: "below" },
      [ctl("you", "arm-isolated", 3, "far"), ctl("you", "armbar-fulcrum", 3, "far"), ctl("you", "mount-base", 2)]),
    POINTS.tapTop),
  S("sit.mount.high.top.tap-mounted-triangle",
    st({ posture: 0.8, base: 0.8, square: 0.85, pressure: 0.9, mobility: 0.5, head: "above" },
      { posture: 0.05, base: 0.05, square: 0.2, pressure: 0, mobility: 0.05, head: "below" },
      [ctl("you", "triangle-lock", 3, "near"), ctl("you", "arm-isolated", 3, "near"), ctl("you", "mount-base", 1)]),
    POINTS.tapTop),

  // ---- bottom: square mount --------------------------------------------------------------------
  S("sit.mount.bottom.flat",
    st(
      { posture: 0.1, base: 0.2, square: 0.3, pressure: 0.02, mobility: 0.2, head: "below" },
      { posture: 0.8, base: 0.8, square: 0.85, pressure: 0.8, mobility: 0.7, head: "above" },
      [ctl("them", "mount-base", 3), ctl("them", "head-control", 1), ctl("them", "chest-pressure", 2)],
    ), POINTS.mountBottom),
  S("sit.mount.bottom.ezekiel",
    st(
      { posture: 0.05, base: 0.2, square: 0.3, pressure: 0.01, mobility: 0.2, head: "below" },
      { posture: 0.8, base: 0.8, square: 0.85, pressure: 0.9, mobility: 0.65, head: "above" },
      [ctl("them", "head-control", 3), ctl("them", "guillotine-grip", 2), ctl("them", "mount-base", 2)],
    ), POINTS.mountBottom),
  S("sit.mount.bottom.gift-wrap",
    st(
      { posture: 0.1, base: 0.2, square: 0.2, pressure: 0.02, mobility: 0.15, head: "below" },
      { posture: 0.8, base: 0.8, square: 0.85, pressure: 0.8, mobility: 0.65, head: "above" },
      [ctl("them", "mount-base", 3), ctl("them", "arm-isolated", 3, "near"), ctl("them", "head-control", 1)],
    ), POINTS.mountBottom),
  S("sit.mount.bottom.frames-in",
    st(
      { posture: 0.3, base: 0.4, square: 0.4, pressure: 0.05, mobility: 0.45, head: "below" },
      { posture: 0.75, base: 0.75, square: 0.8, pressure: 0.65, mobility: 0.7, head: "above" },
      [ctl("you", "frame-hip", 2), ctl("you", "elbow-knee-connection", 1), ctl("them", "mount-base", 2),
        ctl("them", "chest-pressure", 2)],
    ), POINTS.mountBottom),
  S("sit.mount.bottom.upa-set",
    st(
      { posture: 0.35, base: 0.5, square: 0.4, pressure: 0.1, mobility: 0.45, head: "below" },
      { posture: 0.75, base: 0.75, square: 0.8, pressure: 0.7, mobility: 0.65, head: "above" },
      [ctl("you", "overhook", 1, "near"), ctl("you", "elbow-knee-connection", 1), ctl("them", "mount-base", 2),
        ctl("them", "chest-pressure", 2)],
    ), POINTS.mountBottom),
  S("sit.mount.bottom.high",
    st(
      { posture: 0.05, base: 0.2, square: 0.3, pressure: 0.01, mobility: 0.15, head: "below" },
      { posture: 0.8, base: 0.8, square: 0.85, pressure: 0.85, mobility: 0.65, head: "above" },
      [ctl("them", "mount-base", 3), ctl("them", "arm-isolated", 2, "near"), ctl("them", "head-control", 2)],
    ), POINTS.mountBottom),
  S("sit.mount.bottom.technical",
    st(
      { posture: 0.15, base: 0.25, square: 0.1, pressure: 0.02, mobility: 0.2, head: "below" },
      { posture: 0.75, base: 0.75, square: 0.75, pressure: 0.75, mobility: 0.65, head: "above" },
      [ctl("them", "mount-base", 2), ctl("them", "head-control", 2), ctl("you", "frame-hip", 1)],
    ), POINTS.mountBottom),
  S("sit.mount.bottom.arm-triangle",
    st(
      { posture: 0.05, base: 0.2, square: 0.3, pressure: 0.01, mobility: 0.15, head: "below" },
      { posture: 0.8, base: 0.8, square: 0.85, pressure: 0.9, mobility: 0.6, head: "above" },
      [ctl("them", "arm-isolated", 3, "near"), ctl("them", "head-control", 3), ctl("them", "mount-base", 2)],
    ), POINTS.mountBottom),
  S("sit.mount.bottom.mounted-triangle",
    st(
      { posture: 0.05, base: 0.15, square: 0.25, pressure: 0.01, mobility: 0.1, head: "below" },
      { posture: 0.8, base: 0.7, square: 0.85, pressure: 0.9, mobility: 0.6, head: "above" },
      [ctl("them", "triangle-lock", 3, "near"), ctl("them", "arm-isolated", 2, "near"), ctl("them", "mount-base", 1)],
    ), POINTS.mountBottom),
  S("sit.mount.bottom.smount-armbar",
    st(
      { posture: 0.05, base: 0.15, square: 0.25, pressure: 0.01, mobility: 0.1, head: "below" },
      { posture: 0.8, base: 0.7, square: 0.85, pressure: 0.85, mobility: 0.6, head: "above" },
      [ctl("them", "arm-isolated", 3, "far"), ctl("them", "armbar-fulcrum", 2, "far"), ctl("them", "mount-base", 1)],
    ), POINTS.mountBottom),
  S("sit.mount.bottom.kimura-grip",
    st(
      { posture: 0.1, base: 0.2, square: 0.25, pressure: 0.02, mobility: 0.15, head: "below" },
      { posture: 0.8, base: 0.75, square: 0.85, pressure: 0.8, mobility: 0.6, head: "above" },
      [ctl("them", "kimura-grip", 3, "far"), ctl("them", "arm-isolated", 2, "far"), ctl("them", "mount-base", 2)],
    ), POINTS.mountBottom),
  S("sit.mount.bottom.wrist-pinned",
    st(
      { posture: 0.1, base: 0.2, square: 0.3, pressure: 0.02, mobility: 0.2, head: "below" },
      { posture: 0.8, base: 0.75, square: 0.85, pressure: 0.8, mobility: 0.65, head: "above" },
      [ctl("them", "arm-isolated", 3, "far"), ctl("them", "figure-four", 2, "far"), ctl("them", "mount-base", 2)],
    ), POINTS.mountBottom),
  S("sit.mount.bottom.half-recovered",
    st(
      { posture: 0.3, base: 0.35, square: 0.35, pressure: 0.05, mobility: 0.4, head: "below" },
      { posture: 0.7, base: 0.7, square: 0.75, pressure: 0.65, mobility: 0.65, head: "above" },
      [ctl("you", "knee-shield", 2, "near"), ctl("you", "half-guard-lockdown", 1), ctl("them", "crossface", 1, "far"),
        ctl("them", "mount-base", 1)],
    ), POINTS.mountBottom),

  // ---- bottom: taps ----------------------------------------------------------------------------
  S("sit.mount.bottom.tapped-armbar-mount",
    st({ posture: 0.05, base: 0.05, square: 0.2, pressure: 0, mobility: 0.05, head: "below" },
      { posture: 0.8, base: 0.75, square: 0.85, pressure: 0.85, mobility: 0.5, head: "above" },
      [ctl("them", "arm-isolated", 3, "far"), ctl("them", "armbar-fulcrum", 3, "far"), ctl("them", "mount-base", 1)]),
    POINTS.tapBottom),
  S("sit.mount.bottom.tapped-mounted-triangle",
    st({ posture: 0.05, base: 0.05, square: 0.2, pressure: 0, mobility: 0.05, head: "below" },
      { posture: 0.8, base: 0.75, square: 0.85, pressure: 0.9, mobility: 0.5, head: "above" },
      [ctl("them", "triangle-lock", 3, "near"), ctl("them", "arm-isolated", 3, "near"), ctl("them", "mount-base", 1)]),
    POINTS.tapBottom),
  S("sit.mount.bottom.tapped-arm-triangle-mount",
    st({ posture: 0.05, base: 0.05, square: 0.2, pressure: 0, mobility: 0.05, head: "below" },
      { posture: 0.8, base: 0.75, square: 0.85, pressure: 0.9, mobility: 0.5, head: "above" },
      [ctl("them", "arm-isolated", 3, "near"), ctl("them", "head-control", 3), ctl("them", "mount-base", 2)]),
    POINTS.tapBottom),
  S("sit.mount.bottom.tapped-kimura-mount",
    st({ posture: 0.05, base: 0.05, square: 0.2, pressure: 0, mobility: 0.05, head: "below" },
      { posture: 0.8, base: 0.75, square: 0.85, pressure: 0.85, mobility: 0.5, head: "above" },
      [ctl("them", "kimura-grip", 3, "far"), ctl("them", "arm-isolated", 3, "far"), ctl("them", "mount-base", 2)]),
    POINTS.tapBottom),
  S("sit.mount.bottom.tapped-americana-mount",
    st({ posture: 0.05, base: 0.05, square: 0.2, pressure: 0, mobility: 0.05, head: "below" },
      { posture: 0.8, base: 0.75, square: 0.85, pressure: 0.85, mobility: 0.5, head: "above" },
      [ctl("them", "arm-isolated", 3, "far"), ctl("them", "figure-four", 3, "far"), ctl("them", "mount-base", 2)]),
    POINTS.tapBottom),
  S("sit.mount.bottom.tapped-ezekiel",
    st({ posture: 0.05, base: 0.05, square: 0.2, pressure: 0, mobility: 0.05, head: "below" },
      { posture: 0.8, base: 0.75, square: 0.85, pressure: 0.9, mobility: 0.5, head: "above" },
      [ctl("them", "head-control", 3), ctl("them", "guillotine-grip", 3), ctl("them", "mount-base", 2)]),
    POINTS.tapBottom),
];

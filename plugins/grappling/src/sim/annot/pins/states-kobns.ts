/** Micro-state for knee-on-belly and north-south, top and bottom. */
import { ctl, POINTS, sit, st } from "./helpers.ts";
import type { SituationSim } from "../../types.ts";

const S = sit;

export const KOBNS_STATES: SituationSim[] = [
  // ---- knee on belly top -----------------------------------------------------------------------
  S("sit.kob.top.settled",
    st(
      { posture: 0.8, base: 0.7, square: 0.8, pressure: 0.8, mobility: 0.7, head: "above" },
      { posture: 0.15, base: 0.2, square: 0.3, pressure: 0.05, mobility: 0.3, head: "outside" },
      [ctl("you", "knee-on-belly", 3), ctl("you", "near-hip-block", 1, "far"), ctl("you", "wrist-tie", 1, "near"),
        ctl("them", "frame-hip", 1, "near")],
    ), POINTS.kobTop),
  S("sit.kob.top.pushing-knee",
    st(
      { posture: 0.75, base: 0.6, square: 0.8, pressure: 0.7, mobility: 0.75, head: "above" },
      { posture: 0.2, base: 0.3, square: 0.35, pressure: 0.1, mobility: 0.45, head: "outside" },
      [ctl("you", "knee-on-belly", 2), ctl("them", "frame-hip", 2, "near"), ctl("you", "near-hip-block", 1, "far")],
    ), POINTS.kobTop),
  S("sit.kob.top.hips-escaping",
    st(
      { posture: 0.7, base: 0.55, square: 0.7, pressure: 0.6, mobility: 0.75, head: "above" },
      { posture: 0.2, base: 0.35, square: 0.25, pressure: 0.1, mobility: 0.65, head: "outside" },
      [ctl("you", "knee-on-belly", 1), ctl("them", "knee-shield", 1, "near"), ctl("them", "frame-hip", 1, "far")],
    ), POINTS.kobTop),
  S("sit.kob.top.turning-away",
    st(
      { posture: 0.65, base: 0.6, square: 0.65, pressure: 0.65, mobility: 0.75, head: "above" },
      { posture: 0.25, base: 0.4, square: 0.1, pressure: 0.1, mobility: 0.6, head: "outside" },
      [ctl("you", "knee-on-belly", 2), ctl("you", "near-hip-block", 1, "far")],
    ), POINTS.kobTop),
  S("sit.kob.top.tap-armbar",
    st({ posture: 0.75, base: 0.7, square: 0.75, pressure: 0.8, mobility: 0.6, head: "above" },
      { posture: 0.1, base: 0.1, square: 0.2, pressure: 0, mobility: 0.05, head: "outside" },
      [ctl("you", "arm-isolated", 3, "far"), ctl("you", "armbar-fulcrum", 2, "far"), ctl("you", "knee-on-belly", 2)]),
    POINTS.tapTop),

  // ---- north-south top -------------------------------------------------------------------------
  S("sit.ns.top.settled",
    st(
      { posture: 0.75, base: 0.75, square: 0.6, pressure: 0.85, mobility: 0.65, head: "above" },
      { posture: 0.15, base: 0.2, square: 0.4, pressure: 0.05, mobility: 0.25, head: "outside" },
      [ctl("you", "chest-pressure", 3), ctl("you", "head-control", 2), ctl("you", "bodylock", 2),
        ctl("them", "inside-position", 1)],
    ), POINTS.nsTop),
  S("sit.ns.top.choke-set",
    st(
      { posture: 0.75, base: 0.75, square: 0.6, pressure: 0.85, mobility: 0.65, head: "above" },
      { posture: 0.15, base: 0.2, square: 0.35, pressure: 0.05, mobility: 0.2, head: "outside" },
      [ctl("you", "head-control", 3), ctl("you", "chest-pressure", 3), ctl("you", "underhook", 2, "far")],
    ), POINTS.nsTop),
  S("sit.ns.top.arms-hugged",
    st(
      { posture: 0.7, base: 0.75, square: 0.6, pressure: 0.8, mobility: 0.65, head: "above" },
      { posture: 0.2, base: 0.25, square: 0.4, pressure: 0.05, mobility: 0.4, head: "outside" },
      [ctl("you", "chest-pressure", 3), ctl("you", "head-control", 1), ctl("them", "inside-position", 2)],
    ), POINTS.nsTop),
  S("sit.ns.top.arm-extended",
    st(
      { posture: 0.7, base: 0.7, square: 0.6, pressure: 0.75, mobility: 0.7, head: "above" },
      { posture: 0.2, base: 0.3, square: 0.5, pressure: 0.1, mobility: 0.4, head: "outside" },
      [ctl("you", "chest-pressure", 2), ctl("you", "head-control", 1), ctl("them", "frame-hip", 1, "far")],
    ), POINTS.nsTop),
  S("sit.ns.top.they-shrimping",
    st(
      { posture: 0.65, base: 0.6, square: 0.6, pressure: 0.65, mobility: 0.75, head: "above" },
      { posture: 0.25, base: 0.35, square: 0.3, pressure: 0.1, mobility: 0.65, head: "outside" },
      [ctl("you", "chest-pressure", 2), ctl("them", "knee-shield", 2, "near"), ctl("them", "frame-hip", 1, "far")],
    ), POINTS.nsTop),
  S("sit.ns.top.tap-ns-choke",
    st({ posture: 0.8, base: 0.75, square: 0.6, pressure: 0.9, mobility: 0.5, head: "above" },
      { posture: 0.1, base: 0.1, square: 0.3, pressure: 0, mobility: 0.05, head: "outside" },
      [ctl("you", "head-control", 3), ctl("you", "chest-pressure", 3)]),
    POINTS.tapTop),
  S("sit.ns.top.tap-kimura",
    st({ posture: 0.8, base: 0.75, square: 0.6, pressure: 0.85, mobility: 0.5, head: "above" },
      { posture: 0.1, base: 0.1, square: 0.3, pressure: 0, mobility: 0.05, head: "outside" },
      [ctl("you", "kimura-grip", 3, "far"), ctl("you", "arm-isolated", 3, "far"), ctl("you", "chest-pressure", 3)]),
    POINTS.tapTop),
  S("sit.ns.top.tap-armbar-ns",
    st({ posture: 0.8, base: 0.75, square: 0.6, pressure: 0.85, mobility: 0.5, head: "above" },
      { posture: 0.1, base: 0.1, square: 0.3, pressure: 0, mobility: 0.05, head: "outside" },
      [ctl("you", "arm-isolated", 3, "far"), ctl("you", "armbar-fulcrum", 2, "far"), ctl("you", "chest-pressure", 2)]),
    POINTS.tapTop),

  // ---- knee on belly bottom --------------------------------------------------------------------
  S("sit.kob.bottom.pinned",
    st(
      { posture: 0.1, base: 0.2, square: 0.3, pressure: 0.02, mobility: 0.25, head: "outside" },
      { posture: 0.8, base: 0.7, square: 0.8, pressure: 0.8, mobility: 0.7, head: "above" },
      [ctl("them", "knee-on-belly", 3), ctl("them", "near-hip-block", 1, "far"), ctl("you", "inside-position", 1)],
    ), POINTS.kobBottom),
  S("sit.kob.bottom.knee-framed",
    st(
      { posture: 0.25, base: 0.35, square: 0.4, pressure: 0.05, mobility: 0.45, head: "outside" },
      { posture: 0.75, base: 0.65, square: 0.75, pressure: 0.65, mobility: 0.7, head: "above" },
      [ctl("you", "frame-hip", 2, "near"), ctl("you", "inside-position", 1), ctl("them", "knee-on-belly", 2),
        ctl("them", "near-hip-block", 1, "far")],
    ), POINTS.kobBottom),
  S("sit.kob.bottom.turning",
    st(
      { posture: 0.2, base: 0.3, square: 0.1, pressure: 0.03, mobility: 0.45, head: "outside" },
      { posture: 0.75, base: 0.65, square: 0.7, pressure: 0.7, mobility: 0.7, head: "above" },
      [ctl("them", "knee-on-belly", 2), ctl("them", "near-hip-block", 1, "far")],
    ), POINTS.kobBottom),

  // ---- north-south bottom ----------------------------------------------------------------------
  S("sit.ns.bottom.pinned",
    st(
      { posture: 0.1, base: 0.2, square: 0.4, pressure: 0.02, mobility: 0.2, head: "outside" },
      { posture: 0.75, base: 0.75, square: 0.6, pressure: 0.85, mobility: 0.65, head: "above" },
      [ctl("them", "chest-pressure", 3), ctl("them", "head-control", 2), ctl("them", "bodylock", 2),
        ctl("you", "inside-position", 1)],
    ), POINTS.nsBottom),
  S("sit.ns.bottom.hips-turned",
    st(
      { posture: 0.25, base: 0.35, square: 0.35, pressure: 0.05, mobility: 0.55, head: "outside" },
      { posture: 0.7, base: 0.65, square: 0.55, pressure: 0.7, mobility: 0.65, head: "above" },
      [ctl("you", "frame-hip", 2, "far"), ctl("you", "knee-shield", 1, "near"), ctl("them", "chest-pressure", 2)],
    ), POINTS.nsBottom),
  S("sit.ns.bottom.arm-vulnerable",
    st(
      { posture: 0.15, base: 0.2, square: 0.3, pressure: 0.03, mobility: 0.2, head: "outside" },
      { posture: 0.75, base: 0.7, square: 0.6, pressure: 0.8, mobility: 0.6, head: "above" },
      [ctl("them", "kimura-grip", 3, "far"), ctl("them", "arm-isolated", 2, "far"), ctl("them", "chest-pressure", 3)],
    ), POINTS.nsBottom),
  S("sit.ns.bottom.choke-threat",
    st(
      { posture: 0.1, base: 0.2, square: 0.35, pressure: 0.02, mobility: 0.2, head: "outside" },
      { posture: 0.75, base: 0.7, square: 0.6, pressure: 0.85, mobility: 0.6, head: "above" },
      [ctl("them", "head-control", 3), ctl("them", "chest-pressure", 3)],
    ), POINTS.nsBottom),
  S("sit.ns.bottom.tapped-ns-choke",
    st({ posture: 0.05, base: 0.05, square: 0.25, pressure: 0, mobility: 0.05, head: "outside" },
      { posture: 0.75, base: 0.7, square: 0.6, pressure: 0.9, mobility: 0.5, head: "above" },
      [ctl("them", "head-control", 3), ctl("them", "chest-pressure", 3)]),
    POINTS.tapBottom),
  S("sit.ns.bottom.tapped-kimura",
    st({ posture: 0.1, base: 0.05, square: 0.25, pressure: 0, mobility: 0.05, head: "outside" },
      { posture: 0.75, base: 0.7, square: 0.6, pressure: 0.85, mobility: 0.5, head: "above" },
      [ctl("them", "kimura-grip", 3, "far"), ctl("them", "arm-isolated", 3, "far"), ctl("them", "chest-pressure", 3)]),
    POINTS.tapBottom),
  S("sit.ns.bottom.tapped-armbar-ns",
    st({ posture: 0.1, base: 0.05, square: 0.25, pressure: 0, mobility: 0.05, head: "outside" },
      { posture: 0.75, base: 0.7, square: 0.6, pressure: 0.85, mobility: 0.5, head: "above" },
      [ctl("them", "arm-isolated", 3, "far"), ctl("them", "armbar-fulcrum", 2, "far"), ctl("them", "chest-pressure", 2)]),
    POINTS.tapBottom),
];

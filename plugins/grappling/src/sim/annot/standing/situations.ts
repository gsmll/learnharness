/** SituationSim for every authored standing-region situation: the micro state you arrive in. */
import type { SituationSim } from "../../types.ts";
import { BACK_POINTS, Y, T, b, c, s, st } from "./helpers.ts";

const P = BACK_POINTS;

export const STANDING_SITUATIONS: SituationSim[] = [
  // ---- neutral and ties ---------------------------------------------------------------------------
  s("sit.stand.neutral.distance", st([], b(.88, .84, 1, .3, .88, .08, "neutral"), b(.88, .84, 1, .3, .88, .08, "neutral"))),
  s("sit.stand.neutral.wrist-control", st(
    [c(Y, "wrist-tie", 3, "right"), c(Y, "two-on-one", 2, "right")],
    b(.9, .8, .95, .45, .82, .1, "above"), b(.82, .78, .7, .3, .82, .12, "neutral"))),
  s("sit.stand.neutral.wrist-controlled", st(
    [c(T, "wrist-tie", 3, "right"), c(T, "two-on-one", 2, "right")],
    b(.7, .68, .75, .25, .8, .14, "neutral"), b(.92, .8, .95, .5, .82, .08, "above"))),
  s("sit.stand.neutral.shot-incoming", st(
    [],
    b(.85, .62, .95, .35, .78, .14, "above"), b(.5, .55, .85, .62, .82, .16, "below"))),
  s("sit.stand.neutral.arm-dragged", st(
    [c(T, "two-on-one", 2, "right"), c(T, "arm-drag-angle", 2)],
    b(.6, .55, .35, .22, .72, .18, "neutral"), b(.85, .78, .9, .5, .82, .16, "above"))),
  s("sit.stand.neutral.beside-them", st(
    [c(Y, "wrist-tie", 2, "left")],
    b(.85, .78, .45, .45, .85, .12, "inside"), b(.88, .8, .9, .3, .8, .1, "neutral"))),

  s("sit.stand.collar-tie.you-tie", st(
    [c(Y, "collar-tie", 2, "right"), c(Y, "wrist-tie", 2, "left"), c(T, "frame-bicep", 1, "left")],
    b(.9, .8, .95, .5, .85, .12, "inside"), b(.78, .75, .9, .32, .8, .14, "below"))),
  s("sit.stand.collar-tie.they-posture", st(
    [c(Y, "collar-tie", 2, "right"), c(Y, "wrist-tie", 2, "left"), c(T, "frame-bicep", 2, "left")],
    b(.78, .7, .9, .4, .8, .16, "inside"), b(.95, .85, 1, .55, .82, .1, "above"))),
  s("sit.stand.collar-tie.they-tie", st(
    [c(T, "collar-tie", 2, "right"), c(T, "wrist-tie", 2, "left"), c(Y, "frame-bicep", 1, "left")],
    b(.55, .62, .8, .22, .72, .2, "below"), b(.92, .82, .95, .55, .82, .1, "above"))),
  s("sit.stand.collar-tie.mutual", st(
    [c(Y, "collar-tie", 2, "right"), c(Y, "wrist-tie", 2, "left"), c(T, "collar-tie", 2, "left"), c(T, "wrist-tie", 2, "right")],
    b(.88, .78, .95, .45, .82, .14, "inside"), b(.88, .78, .95, .45, .82, .14, "inside"))),
  s("sit.stand.collar-tie.stepping", st(
    [c(Y, "collar-tie", 2, "right"), c(Y, "wrist-tie", 2, "left"), c(T, "frame-bicep", 1, "left")],
    b(.9, .7, .9, .52, .85, .14, "inside"), b(.85, .62, .85, .35, .8, .16, "below"))),

  s("sit.stand.underhook.over-under", st(
    [c(Y, "underhook", 2, "right"), c(Y, "head-position-inside", 2, "right"), c(T, "overhook", 2, "right"), c(T, "underhook", 1, "left")],
    b(.88, .75, .95, .55, .78, .16, "inside"), b(.88, .75, .95, .55, .78, .16, "inside"))),
  s("sit.stand.underhook.double", st(
    [c(Y, "underhook", 3, "right"), c(Y, "underhook", 3, "left"), c(Y, "head-position-inside", 2), c(T, "overhook", 1, "right")],
    b(.9, .72, .95, .7, .75, .18, "inside"), b(.72, .68, .85, .3, .68, .22, "below"))),
  s("sit.stand.underhook.they-underhook", st(
    [c(T, "underhook", 2, "right"), c(T, "head-position-inside", 2, "right"), c(Y, "overhook", 1, "right")],
    b(.6, .62, .75, .25, .72, .2, "outside"), b(.9, .78, .95, .62, .8, .12, "inside"))),
  s("sit.stand.underhook.they-double", st(
    [c(T, "underhook", 3, "right"), c(T, "underhook", 3, "left"), c(T, "head-position-inside", 3), c(Y, "overhook", 1, "right")],
    b(.4, .42, .6, .18, .55, .26, "below"), b(.92, .8, .95, .75, .78, .12, "inside"))),
  s("sit.stand.underhook.whizzered", st(
    [c(Y, "underhook", 2, "right"), c(T, "whizzer", 2, "right")],
    b(.82, .7, .85, .45, .75, .18, "inside"), b(.82, .72, .85, .45, .75, .18, "outside"))),

  s("sit.stand.bodylock.front-locked", st(
    [c(Y, "bodylock", 3), c(T, "whizzer", 1, "right")],
    b(.82, .78, .9, .8, .7, .2, "inside"), b(.62, .6, .8, .25, .62, .24, "above"))),
  s("sit.stand.bodylock.they-front-locked", st(
    [c(T, "bodylock", 3), c(Y, "frame-neck", 1)],
    b(.35, .5, .65, .18, .6, .26, "below"), b(.88, .8, .92, .82, .78, .14, "above"))),
  s("sit.stand.bodylock.rear-standing", st(
    [c(Y, "bodylock", 3), c(Y, "head-control", 2)],
    b(.9, .82, .3, .75, .72, .16, "above"), b(.5, .5, .5, .2, .55, .26, "below"))),
  s("sit.stand.bodylock.they-rear-standing", st(
    [c(T, "bodylock", 3), c(T, "head-control", 2)],
    b(.45, .45, .4, .2, .55, .28, "below"), b(.9, .82, .3, .78, .75, .14, "above"))),

  // ---- single leg and double leg -------------------------------------------------------------------
  s("sit.stand.single-leg.head-inside", st(
    [c(Y, "single-leg", 3, "right"), c(Y, "head-position-inside", 3, "right"), c(T, "whizzer", 1, "right")],
    b(.82, .6, .85, .75, .65, .24, "inside"), b(.78, .28, .7, .2, .35, .3, "above"))),
  s("sit.stand.single-leg.head-outside", st(
    [c(Y, "single-leg", 3, "right"), c(T, "crossface", 1)],
    b(.7, .55, .8, .6, .6, .28, "outside"), b(.75, .3, .7, .25, .35, .3, "above"))),
  s("sit.stand.single-leg.high-crotch", st(
    [c(Y, "single-leg", 3, "right"), c(Y, "head-position-inside", 3, "right"), c(T, "whizzer", 2, "right")],
    b(.85, .55, .9, .78, .6, .26, "inside"), b(.75, .25, .65, .2, .3, .32, "above"))),
  s("sit.stand.single-leg.hopping", st(
    [c(Y, "single-leg", 3, "right"), c(Y, "head-position-inside", 2, "right"), c(T, "whizzer", 3, "right")],
    b(.8, .55, .85, .7, .6, .34, "inside"), b(.82, .42, .75, .35, .45, .32, "above"))),
  s("sit.stand.single-leg.double-driving", st(
    [c(Y, "double-leg", 3), c(Y, "head-position-inside", 2), c(T, "crossface", 1)],
    b(.78, .58, .9, .78, .62, .28, "inside"), b(.55, .48, .85, .4, .55, .3, "above"))),
  s("sit.stand.single-leg.they-shot", st(
    [c(T, "single-leg", 3, "right"), c(T, "head-position-inside", 3, "right"), c(Y, "whizzer", 2, "right")],
    b(.78, .3, .75, .2, .4, .32, "above"), b(.84, .55, .85, .7, .62, .28, "inside"))),
  s("sit.stand.single-leg.they-shot-head-outside", st(
    [c(T, "single-leg", 3, "right"), c(Y, "overhook", 1, "right")],
    b(.72, .35, .7, .25, .42, .3, "above"), b(.78, .5, .8, .6, .6, .3, "outside"))),
  s("sit.stand.single-leg.they-double-hips", st(
    [c(T, "double-leg", 3), c(T, "head-position-inside", 2), c(Y, "frame-neck", 1)],
    b(.5, .3, .6, .2, .4, .34, "above"), b(.8, .55, .9, .8, .62, .28, "inside"))),

  // ---- front headlock: top -------------------------------------------------------------------------
  s("sit.fh.top.snapped", st(
    [c(Y, "front-headlock", 2), c(T, "frame-hip", 1)],
    b(.88, .78, .9, .7, .8, .18, "above"), b(.35, .55, .7, .2, .6, .24, "below"))),
  s("sit.fh.top.sprawled", st(
    [c(Y, "front-headlock", 2), c(Y, "head-control", 2)],
    b(.85, .85, .95, .85, .7, .2, "above"), b(.18, .25, .45, .15, .3, .35, "below"))),
  s("sit.fh.top.guillotine-wrapped", st(
    [c(Y, "guillotine-grip", 3), c(T, "hand-fight-neck", 1)],
    b(.85, .75, .9, .75, .72, .22, "inside"), b(.3, .45, .6, .15, .45, .4, "below"))),
  s("sit.fh.top.arm-in", st(
    [c(Y, "guillotine-grip", 3, "right"), c(T, "hand-fight-neck", 1)],
    b(.82, .72, .85, .78, .7, .24, "inside"), b(.32, .42, .55, .18, .4, .42, "below"))),
  s("sit.fh.top.arm-threaded", st(
    [c(Y, "darce-grip", 2), c(T, "hand-fight-neck", 1)],
    b(.78, .8, .95, .8, .65, .24, "above"), b(.22, .3, .5, .12, .3, .4, "below"))),
  s("sit.fh.top.hands-clearing", st(
    [c(Y, "front-headlock", 1), c(T, "hand-fight-neck", 2)],
    b(.75, .7, .85, .5, .75, .24, "above"), b(.68, .65, .8, .35, .68, .26, "neutral"))),

  // ---- front headlock: bottom ----------------------------------------------------------------------
  s("sit.fh.bottom.caught", st(
    [c(T, "front-headlock", 2), c(Y, "frame-hip", 1)],
    b(.4, .6, .7, .2, .65, .26, "below"), b(.86, .78, .9, .7, .8, .18, "above"))),
  s("sit.fh.bottom.sprawled-under", st(
    [c(T, "front-headlock", 2), c(T, "chest-pressure", 2)],
    b(.18, .28, .45, .12, .32, .38, "below"), b(.85, .85, .95, .88, .68, .2, "above"))),
  s("sit.fh.bottom.guillotine-wrapped", st(
    [c(T, "guillotine-grip", 3), c(Y, "hand-fight-neck", 1)],
    b(.3, .4, .55, .15, .4, .42, "below"), b(.85, .75, .9, .78, .7, .22, "inside"))),
  s("sit.fh.bottom.arm-threaded", st(
    [c(T, "darce-grip", 2), c(Y, "hand-fight-neck", 1)],
    b(.22, .32, .5, .12, .3, .42, "below"), b(.78, .8, .95, .82, .62, .24, "above"))),
  s("sit.fh.bottom.guillotine-sat", st(
    [c(T, "guillotine-grip", 3), c(T, "closed-guard", 2), c(Y, "frame-hip", 1)],
    b(.45, .45, .65, .2, .55, .4, "below"), b(.78, .6, .85, .75, .5, .26, "inside"))),
  s("sit.fh.bottom.hands-clear", st(
    [c(Y, "hand-fight-neck", 2), c(T, "front-headlock", 1)],
    b(.82, .72, .9, .35, .8, .26, "neutral"), b(.82, .74, .9, .45, .78, .2, "above"))),

  // ---- front headlock terminals --------------------------------------------------------------------
  s("sit.fh.top.tap-guillotine", st(
    [c(Y, "guillotine-grip", 3), c(T, "hand-fight-neck", 1)],
    b(.8, .7, .85, .8, .6, .6, "inside"), b(.2, .35, .5, .1, .25, .85, "below"))),
  s("sit.fh.top.tap-anaconda", st(
    [c(Y, "anaconda-grip", 3), c(T, "hand-fight-neck", 1)],
    b(.75, .78, .95, .85, .55, .55, "above"), b(.18, .3, .45, .1, .2, .88, "below"))),
  s("sit.fh.top.tap-darce", st(
    [c(Y, "darce-grip", 3), c(T, "hand-fight-neck", 1)],
    b(.78, .8, .95, .85, .55, .55, "above"), b(.2, .3, .5, .1, .22, .88, "below"))),
  s("sit.fh.bottom.tap-von-flue", st(
    [c(Y, "chest-pressure", 3), c(Y, "crossface", 2), c(T, "guillotine-grip", 1)],
    b(.9, .85, .8, .9, .4, .35, "above"), b(.25, .3, .6, .15, .2, .75, "below"))),
  s("sit.fh.bottom.tapped-guillotine", st(
    [c(T, "guillotine-grip", 3), c(Y, "hand-fight-neck", 1)],
    b(.2, .3, .5, .1, .2, .9, "below"), b(.82, .72, .88, .82, .55, .35, "inside"))),
  s("sit.fh.bottom.tapped-anaconda", st(
    [c(T, "anaconda-grip", 3), c(Y, "hand-fight-neck", 1)],
    b(.18, .28, .45, .1, .2, .9, "below"), b(.78, .8, .95, .85, .5, .35, "above"))),
  s("sit.fh.bottom.tapped-darce", st(
    [c(T, "darce-grip", 3), c(Y, "hand-fight-neck", 1)],
    b(.18, .28, .45, .1, .2, .9, "below"), b(.78, .8, .95, .85, .5, .35, "above"))),

  // ---- turtle: top ---------------------------------------------------------------------------------
  s("sit.turtle.top.riding", st(
    [c(Y, "turtle-ride", 2), c(Y, "near-hip-block", 1)],
    b(.72, .8, .8, .85, .55, .2, "above"), b(.22, .35, .2, .1, .3, .3, "below"))),
  s("sit.turtle.top.behind", st(
    [c(Y, "turtle-ride", 1), c(Y, "near-hip-block", 2), c(Y, "head-control", 1)],
    b(.7, .8, .7, .82, .55, .22, "above"), b(.18, .32, .15, .1, .28, .32, "below"))),
  s("sit.turtle.top.one-hook", st(
    [c(Y, "back-hooks", 2, "right"), c(Y, "seatbelt", 1)],
    b(.75, .82, .7, .85, .5, .22, "above"), b(.18, .3, .15, .08, .25, .34, "below"))),
  s("sit.turtle.top.arm-under-chin", st(
    [c(Y, "rnc-grip", 2), c(Y, "head-control", 2)],
    b(.78, .82, .75, .88, .5, .24, "above"), b(.2, .3, .2, .08, .22, .4, "below"))),
  s("sit.turtle.top.flattened", st(
    [c(Y, "turtle-ride", 3), c(Y, "chest-pressure", 2)],
    b(.8, .85, .85, .92, .45, .22, "above"), b(.1, .15, .1, .05, .18, .42, "below"))),
  s("sit.turtle.top.they-sitting-out", st(
    [c(Y, "turtle-ride", 1), c(T, "frame-hip", 1)],
    b(.7, .7, .75, .6, .65, .28, "above"), b(.35, .45, .55, .15, .6, .36, "below"))),

  // ---- turtle: bottom ------------------------------------------------------------------------------
  s("sit.turtle.bottom.turtled", st(
    [c(T, "turtle-ride", 2), c(Y, "frame-hip", 1)],
    b(.22, .35, .2, .1, .3, .3, "below"), b(.72, .8, .8, .82, .55, .2, "above"))),
  s("sit.turtle.bottom.chest-on", st(
    [c(T, "turtle-ride", 3), c(T, "chest-pressure", 2)],
    b(.15, .28, .15, .08, .25, .36, "below"), b(.78, .84, .85, .9, .5, .22, "above"))),
  s("sit.turtle.bottom.one-hook", st(
    [c(T, "back-hooks", 2, "right"), c(T, "turtle-ride", 2)],
    b(.18, .3, .25, .08, .28, .38, "below"), b(.76, .82, .75, .86, .5, .22, "above"))),
  s("sit.turtle.bottom.choke-danger", st(
    [c(T, "rnc-grip", 2), c(T, "head-control", 1), c(Y, "hand-fight-neck", 2)],
    b(.2, .3, .25, .08, .22, .42, "below"), b(.78, .82, .8, .88, .5, .24, "above"))),
  s("sit.turtle.bottom.base-up", st(
    [c(Y, "inside-position", 2), c(T, "near-hip-block", 1), c(Y, "frame-hip", 1)],
    b(.55, .62, .5, .25, .62, .34, "neutral"), b(.68, .7, .7, .55, .6, .28, "above"))),
  s("sit.turtle.top.tap-short-choke", st(
    [c(Y, "rnc-grip", 3), c(Y, "head-control", 2), c(T, "hand-fight-neck", 1)],
    b(.8, .82, .8, .9, .45, .35, "above"), b(.15, .25, .2, .05, .15, .88, "below"))),
  s("sit.turtle.bottom.tapped-short-choke", st(
    [c(T, "rnc-grip", 3), c(T, "head-control", 2), c(Y, "hand-fight-neck", 1)],
    b(.15, .25, .2, .05, .15, .9, "below"), b(.8, .82, .8, .9, .45, .35, "above"))),

  // ---- back control: top ---------------------------------------------------------------------------
  s("sit.back.seatbelt.top.secured", st(
    [c(Y, "seatbelt", 3), c(T, "hand-fight-neck", 1)],
    b(.85, .82, .35, .8, .55, .18, "above"), b(.5, .55, .45, .2, .55, .3, "below"))),
  s("sit.back.seatbelt.top.chin-tucked", st(
    [c(Y, "seatbelt", 3), c(T, "hand-fight-neck", 2)],
    b(.85, .82, .35, .8, .55, .2, "above"), b(.45, .5, .4, .15, .5, .34, "below"))),
  s("sit.back.hooks.top.hooks-in", st(
    [c(Y, "seatbelt", 3), c(Y, "back-hooks", 3), c(T, "hand-fight-neck", 1)],
    b(.88, .85, .3, .85, .55, .18, "above"), b(.45, .5, .4, .15, .45, .32, "below")), P(Y)),
  s("sit.back.hooks.top.choke-hand-fight", st(
    [c(Y, "rnc-grip", 2), c(Y, "back-hooks", 3), c(T, "hand-fight-neck", 3)],
    b(.88, .85, .3, .88, .55, .2, "above"), b(.45, .5, .4, .15, .42, .35, "below")), P(Y)),
  s("sit.back.hooks.top.armbar-isolated", st(
    [c(Y, "armbar-fulcrum", 2), c(Y, "arm-isolated", 2), c(Y, "back-hooks", 2), c(T, "hand-fight-neck", 1)],
    b(.82, .8, .4, .85, .5, .22, "above"), b(.4, .45, .45, .15, .4, .38, "below")), P(Y)),
  s("sit.back.bodytri.top.locked", st(
    [c(Y, "seatbelt", 3), c(Y, "body-triangle", 3), c(T, "hand-fight-neck", 1)],
    b(.9, .88, .25, .9, .45, .18, "above"), b(.42, .45, .35, .12, .35, .35, "below")), P(Y)),

  // ---- back control: bottom ------------------------------------------------------------------------
  s("sit.back.bottom.seatbelt-on", st(
    [c(T, "seatbelt", 3), c(T, "back-hooks", 1, "left"), c(Y, "hand-fight-neck", 2)],
    b(.5, .55, .45, .2, .55, .3, "below"), b(.85, .82, .35, .8, .55, .18, "above"))),
  s("sit.back.bottom.hooks-in", st(
    [c(T, "seatbelt", 3), c(T, "back-hooks", 3), c(Y, "hand-fight-neck", 2)],
    b(.45, .5, .4, .15, .45, .32, "below"), b(.88, .85, .3, .85, .55, .18, "above")), P(T)),
  s("sit.back.bottom.choke-hand-fight", st(
    [c(T, "rnc-grip", 2), c(T, "back-hooks", 3), c(Y, "hand-fight-neck", 3)],
    b(.45, .5, .4, .15, .42, .35, "below"), b(.88, .85, .3, .88, .55, .2, "above")), P(T)),
  s("sit.back.bottom.hook-cleared", st(
    [c(T, "seatbelt", 2), c(T, "back-hooks", 1, "right"), c(Y, "inside-position", 1)],
    b(.48, .55, .5, .18, .6, .32, "below"), b(.82, .78, .4, .72, .55, .24, "above"))),

  // ---- back control terminals ----------------------------------------------------------------------
  s("sit.back.hooks.top.tap-rnc", st(
    [c(Y, "rnc-grip", 3), c(Y, "back-hooks", 3)],
    b(.85, .85, .3, .9, .4, .4, "above"), b(.2, .3, .35, .05, .2, .9, "below"))),
  s("sit.back.hooks.top.tap-armbar-back", st(
    [c(Y, "armbar-fulcrum", 3), c(Y, "arm-isolated", 3), c(Y, "back-hooks", 2)],
    b(.8, .8, .45, .9, .35, .35, "above"), b(.2, .3, .4, .05, .2, .9, "below"))),
  s("sit.back.bottom.tapped-rnc", st(
    [c(T, "rnc-grip", 3), c(T, "back-hooks", 3)],
    b(.2, .3, .35, .05, .2, .92, "below"), b(.85, .85, .3, .9, .4, .4, "above"))),
  s("sit.back.bottom.tapped-armbar-back", st(
    [c(T, "armbar-fulcrum", 3), c(T, "arm-isolated", 3), c(T, "back-hooks", 2)],
    b(.2, .3, .4, .05, .2, .92, "below"), b(.8, .8, .45, .9, .35, .35, "above"))),

  // ---- late back situations ------------------------------------------------------------------------
  s("sit.back.seatbelt.top.they-turning-in", st(
    [c(Y, "seatbelt", 3), c(T, "frame-hip", 1)],
    b(.8, .75, .55, .72, .6, .24, "above"), b(.55, .55, .6, .2, .65, .3, "below"))),
  s("sit.back.hooks.top.they-standing", st(
    [c(Y, "seatbelt", 3), c(Y, "back-hooks", 3)],
    b(.82, .7, .4, .8, .55, .28, "above"), b(.7, .7, .7, .3, .55, .34, "neutral"))),
  s("sit.back.bottom.bodytri", st(
    [c(T, "seatbelt", 3), c(T, "body-triangle", 3), c(Y, "hand-fight-neck", 2)],
    b(.45, .45, .35, .12, .3, .36, "below"), b(.9, .88, .25, .9, .45, .18, "above")), P(T)),

  // ---- neckties, back triangle, chicken wing and bulldog ------------------------------------------
  s("sit.fh.top.necktie", st(
    [c(Y, "darce-grip", 3), c(Y, "front-headlock", 2), c(T, "frame-hip", 1)],
    b(.78, .7, .85, .8, .55, .26, "above"), b(.2, .35, .45, .1, .3, .4, "below"))),
  s("sit.fh.top.tap-japanese-necktie", st(
    [c(Y, "darce-grip", 3), c(Y, "front-headlock", 3)],
    b(.8, .7, .75, .85, .45, .3, "above"), b(.05, .1, .2, .02, .1, .75, "below"))),
  s("sit.fh.top.tap-peruvian-necktie", st(
    [c(Y, "darce-grip", 3), c(Y, "front-headlock", 2), c(Y, "leg-entanglement", 1)],
    b(.75, .65, .6, .85, .4, .3, "above"), b(.05, .1, .2, .02, .1, .75, "below"))),
  s("sit.back.hooks.top.tap-back-triangle", st(
    [c(Y, "seatbelt", 3), c(Y, "back-hooks", 2), c(Y, "triangle-lock", 3)],
    b(.85, .8, .35, .85, .5, .3, "above"), b(.05, .1, .25, .02, .1, .78, "below"))),
  s("sit.back.seatbelt.top.tap-chicken-wing", st(
    [c(Y, "seatbelt", 3), c(Y, "arm-isolated", 3, "far"), c(T, "hand-fight-neck", 1)],
    b(.85, .8, .35, .85, .5, .3, "above"), b(.1, .2, .3, .03, .15, .7, "below"))),
  s("sit.turtle.top.tap-bulldog", st(
    [c(Y, "turtle-ride", 3), c(Y, "head-control", 3)],
    b(.8, .75, .7, .85, .45, .28, "above"), b(.05, .1, .2, .02, .1, .72, "below"))),
];

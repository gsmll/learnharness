/** Situation ids shared across regions. The cross-region ones are the canonical entry ids fixed by the contract. */

// ---- owned by this region -------------------------------------------------------------------------
export const DISTANCE = "sit.stand.neutral.distance";
export const FH_SPRAWLED = "sit.fh.top.sprawled";
export const FH_SPRAWLED_UNDER = "sit.fh.bottom.sprawled-under";
export const FH_GUILLOTINE = "sit.fh.top.guillotine-wrapped";
export const FH_SNAPPED = "sit.fh.top.snapped";
export const FH_CAUGHT = "sit.fh.bottom.caught";
export const TURTLE_RIDING = "sit.turtle.top.riding";
export const TURTLE_TURTLED = "sit.turtle.bottom.turtled";
export const SEATBELT = "sit.back.seatbelt.top.secured";
export const HOOKS = "sit.back.hooks.top.hooks-in";
export const BACK_ON = "sit.back.bottom.seatbelt-on";

// ---- guards region (canonical) ----------------------------------------------------------------------
export const CLOSED_BROKEN = "sit.closed.bottom.posture-broken";
export const CLOSED_THEY_POSTURED = "sit.closed.bottom.they-postured";
export const CLOSED_TOP = "sit.closed.top.postured";
export const HALF_UNDERHOOK = "sit.halfg.bottom.underhook";
export const HALF_FLAT = "sit.halfg.bottom.flattened";
export const HALF_TOP = "sit.halfg.top.crossface-underhook";
export const BFLY = "sit.butterfly.bottom.seated";
export const OPEN_B = "sit.open.bottom.seated";
export const OPEN_T = "sit.open.top.standing";
export const HQ = "sit.pass.hq.top.entered";

// ---- pins region (canonical) --------------------------------------------------------------------------
export const SIDE_T = "sit.side.top.settled";
export const SIDE_B_FLAT = "sit.side.bottom.flat";
export const SIDE_B_FRAMED = "sit.side.bottom.framed";
export const MOUNT_T = "sit.mount.top.settled";
export const MOUNT_B = "sit.mount.bottom.flat";
export const KESA_T = "sit.kesa.top.settled";
export const KESA_B = "sit.kesa.bottom.trapped";
export const KOB_T = "sit.kob.top.settled";
export const NS_T = "sit.ns.top.settled";

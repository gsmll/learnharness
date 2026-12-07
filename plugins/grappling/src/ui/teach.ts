export interface TeachHost {
  startTeaching?: (options: { goal: string }) => Promise<void>;
  openHome(): void;
}
export type TeachOutcome = "started" | "copied";

/** Open a native teaching session with the goal prefilled when the host offers `startTeaching` (added after the first v1 hosts);
 * otherwise, or if the host refuses the goal (for example it is too long), copy it and open Home for a manual paste. */
export async function teachWithGoal(app: TeachHost, goal: string, copy: (text: string) => Promise<void>): Promise<TeachOutcome> {
  if (typeof app.startTeaching === "function") {
    try {
      await app.startTeaching({ goal });
      return "started";
    } catch { /* fall back to the clipboard */ }
  }
  await copy(goal);
  app.openHome();
  return "copied";
}

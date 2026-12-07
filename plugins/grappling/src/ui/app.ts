import type { ThinkingLevel } from "@earendil-works/pi-agent-core";
import type { PluginFrontendContext, PluginWidgetHandle, PluginButtonProps, PluginModelValue } from "learnharness-plugin-api";
import { buildCurriculum, nodeTeachGoal, unitTeachGoal, type CurriculumUnit } from "../curriculum.ts";
import { indexGraph, type GraphIndex } from "../graph.ts";
import type { Clip, DebriefProposal, Graph, Mark, MasteryState, MasteryView, Settings } from "../types.ts";
import { DEFAULT_SETTINGS } from "../types.ts";
import { h } from "./dom.ts";
import { teachWithGoal } from "./teach.ts";

export interface BackendState {
  settings: Settings;
  mastery: Record<string, MasteryView>;
  proposals: DebriefProposal[];
  activeSpar: { id: string; currentPosition: string; startPosition: string } | null;
  overlayCounts: { nodes: number; edges: number };
  now: number;
}

export const STATE_COLOR: Record<MasteryState | "decaying", string> = {
  unknown: "#8b93a1",
  learned: "#4c8dff",
  drilled: "#16b3b3",
  "hit-live": "#2fb457",
  failing: "#e5484d",
  decaying: "#f0a020",
};
export const STATE_LABEL: Record<MasteryState, string> = {
  unknown: "Unknown", learned: "Learned", drilled: "Drilled", "hit-live": "Hit live", failing: "Failing",
};

export type TabId = "map" | "encyclopedia" | "curriculum" | "matlog" | "spar";

/** Window-lifetime state shared by every tab: the merged graph, mastery views, settings and navigation. */
export class App {
  graph!: GraphIndex;
  state: BackendState = { settings: DEFAULT_SETTINGS, mastery: {}, proposals: [], activeSpar: null, overlayCounts: { nodes: 0, edges: 0 }, now: Date.now() };
  clips: Clip[] = [];
  units: CurriculumUnit[] = [];
  tab: TabId = "map";
  /** Id the Map should select/focus when it next mounts or when `focus` is called. */
  pendingFocus: string | null = null;
  /** Model chosen in the host picker; shared by the Mat log and Spar tabs. Never a silent default. */
  model: PluginModelValue | undefined;
  thinking: ThinkingLevel | undefined;
  modelSpec(): { provider: string; id: string; thinkingLevel?: ThinkingLevel } | null {
    return this.model ? { ...this.model, ...(this.thinking !== undefined ? { thinkingLevel: this.thinking } : {}) } : null;
  }
  private readonly listeners = new Set<(topic: string) => void>();
  private loading: Promise<void> | undefined;
  private tabSwitcher: ((tab: TabId) => void) | undefined;

  constructor(readonly ctx: PluginFrontendContext) {}

  get settings(): Settings { return this.state.settings; }
  view(id: string): MasteryView | undefined { return this.state.mastery[id]; }

  /** Re-read the graph (when it changed) and the small mastery/settings state. */
  async refresh(opts: { graph?: boolean } = {}): Promise<void> {
    const run = async () => {
      if (opts.graph || !this.graph) {
        const g = await this.ctx.call<Graph>("graph");
        this.graph = indexGraph(g);
        this.units = buildCurriculum(this.graph);
      }
      this.state = await this.ctx.call<BackendState>("state");
      this.clips = await this.ctx.call<Clip[]>("clips.list");
      this.emit("state");
    };
    this.loading = (this.loading ?? Promise.resolve()).then(run, run);
    await this.loading;
  }

  subscribe(fn: (topic: string) => void, signal: AbortSignal): void {
    this.listeners.add(fn);
    signal.addEventListener("abort", () => this.listeners.delete(fn), { once: true });
  }
  emit(topic: string): void { for (const fn of [...this.listeners]) fn(topic); }

  registerTabSwitcher(fn: ((tab: TabId) => void) | undefined): void { this.tabSwitcher = fn; }
  go(tab: TabId): void { this.tab = tab; this.tabSwitcher?.(tab); }
  /** Show a graph id on the Map. */
  showOnMap(id: string): void { this.pendingFocus = id; this.go("map"); this.emit("focus"); }

  async mark(id: string, mark: Mark): Promise<void> {
    await this.ctx.call("mastery.mark", { id, mark });
    await this.refresh();
  }

  /** Open a native teaching session with the goal prefilled (not sent) when the host supports it; otherwise copy the goal and open Home. */
  async teach(goal: string): Promise<void> {
    await teachWithGoal(this.ctx.app, goal, copyText);
  }
  teachNode(id: string): Promise<void> { return this.teach(nodeTeachGoal(this.graph, id, this.settings)); }
  teachUnit(unit: CurriculumUnit): Promise<void> { return this.teach(unitTeachGoal(this.graph, unit, this.settings)); }
}

export async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    return;
  } catch { /* fall through to the legacy path */ }
  const area = h("textarea", { style: "position:fixed;opacity:0;left:-1000px", attrs: { "aria-hidden": "true" } });
  area.value = text;
  document.body.append(area);
  area.select();
  document.execCommand("copy");
  area.remove();
}

/** Mount a host button into a container; the container is cleared first. */
export function mountButton(app: App, container: HTMLElement, props: PluginButtonProps, signal: AbortSignal): PluginWidgetHandle<PluginButtonProps> {
  return app.ctx.ui.mountButton(container, props, { signal });
}

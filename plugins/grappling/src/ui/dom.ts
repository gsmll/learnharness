/** Tiny DOM helpers. Text is always inserted via textContent; never innerHTML. */
type Child = Node | string | number | false | null | undefined;
export interface Attrs {
  class?: string;
  title?: string;
  text?: string;
  style?: string;
  on?: Partial<{ [K in keyof HTMLElementEventMap]: (event: HTMLElementEventMap[K]) => void }>;
  attrs?: Record<string, string>;
  dataset?: Record<string, string>;
}

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (attrs.class) el.className = attrs.class;
  if (attrs.title) el.title = attrs.title;
  if (attrs.text !== undefined) el.textContent = attrs.text;
  if (attrs.style) el.setAttribute("style", attrs.style);
  for (const [k, v] of Object.entries(attrs.attrs ?? {})) el.setAttribute(k, v);
  for (const [k, v] of Object.entries(attrs.dataset ?? {})) el.dataset[k] = v;
  for (const [k, fn] of Object.entries(attrs.on ?? {})) if (fn) el.addEventListener(k, fn as EventListener);
  append(el, children);
  return el;
}
export function append(el: Element, children: Child[]): void {
  for (const c of children) {
    if (c === false || c === null || c === undefined) continue;
    el.append(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
  }
}
export function clear(el: Element): void { el.replaceChildren(); }

const SVG_NS = "http://www.w3.org/2000/svg";
export function svg<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, ...children: (Node | null | false)[]): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  for (const c of children) if (c) el.append(c);
  return el;
}

export function fmtDate(t: number): string { return new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" }); }
export function pct(x: number | null): string { return x === null ? "n/a" : `${Math.round(x * 100)}%`; }

/** Tiny DOM builder. Text is always inserted as text nodes, never as HTML. */
type Child = Node | string | number | null | undefined | false | Child[];
type Props = Record<string, unknown> & { class?: string; text?: string };

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
	const el = document.createElement(tag);
	for (const [key, value] of Object.entries(props)) {
		if (value === undefined || value === null || value === false) continue;
		if (key === "class") el.className = String(value);
		else if (key === "text") el.textContent = String(value);
		else if (key.startsWith("on") && typeof value === "function") el.addEventListener(key.slice(2).toLowerCase(), value as EventListener);
		else if (key === "value" || key === "checked" || key === "disabled" || key === "selected") (el as unknown as Record<string, unknown>)[key] = value;
		else el.setAttribute(key, value === true ? "" : String(value));
	}
	append(el, children);
	return el;
}

/** Append children to an existing element, skipping null/false and flattening arrays. */
export function put(parent: ParentNode, ...children: Child[]): void { append(parent, children); }

function append(parent: ParentNode, children: Child[]): void {
	for (const child of children) {
		if (child === null || child === undefined || child === false) continue;
		if (Array.isArray(child)) append(parent, child);
		else parent.append(child instanceof Node ? child : document.createTextNode(String(child)));
	}
}

export function clear(el: Element): void { el.replaceChildren(); }

/** SVG elements need the SVG namespace. */
export function svg(markup: string): SVGSVGElement {
	const template = document.createElement("template");
	template.innerHTML = markup.trim();
	return template.content.firstElementChild as SVGSVGElement;
}

export const esc = (s: string): string => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function errorText(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}

/** Run an async action and show failures in `target`, never throwing into the host. */
export async function guarded(target: HTMLElement | null, action: () => Promise<void> | void): Promise<void> {
	try { if (target) target.textContent = ""; await action(); }
	catch (error) { if (target) target.textContent = errorText(error); else console.error(error); }
}

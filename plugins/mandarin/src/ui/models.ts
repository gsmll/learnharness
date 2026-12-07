/** Resolve the host's configured model slot for a plugin picker.
 *
 * The host catalog exposes cheap/strong slots; an unset slot means "no default", never a phantom model.
 * Purely a starting value: the learner can always change the picker, and an explicit choice is never overridden.
 */
import type { PluginModelValue } from "learnharness-plugin-api";
import type { Deps } from "./context.ts";

export type ModelPurpose = "chat" | "debrief" | "write";

const cache = new Map<string, Promise<PluginModelValue | null>>();

export function defaultModel(deps: Deps, purpose: ModelPurpose): Promise<PluginModelValue | null> {
	const key = `${deps.ctx.manifest.id}:${purpose}`;
	let pending = cache.get(key);
	if (!pending) {
		pending = deps.call<PluginModelValue | null>("models.default", { purpose })
			.catch(() => null);
		cache.set(key, pending);
	}
	return pending;
}

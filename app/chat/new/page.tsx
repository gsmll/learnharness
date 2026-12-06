import { NewSession } from "@/components/new-session";
import { readSettingsRecord } from "@/src/server";
import { PLUGIN_TEACHING_GOAL_MAX_LENGTH, slotsConfigured } from "@/src/core";

export const dynamic = "force-dynamic";

/**
 * The draft view behind "+ New session" (owner, 2026-09-13): NO session is
 * created until the first message is sent — the view is a sessionless empty
 * chat; on send it creates the chat (title = that message) and redirects to
 * the real page, whose initialPrompt path delivers the message as turn 1.
 * Static segment beats the dynamic [id] route — "new" is never a chat id.
 *
 * `?goal=` prefills the composer (plugin `ctx.app.startTeaching`): it is
 * only draft text, never sent or stored here, so a bad value is just ignored.
 *
 * The draft's model control binds the STRONG SLOT (the new-session
 * default); the session the first send creates is stamped from it
 * server-side (per-session models, owner 2026-09-28).
 */
export default async function NewSessionPage({
	searchParams,
}: {
	searchParams: Promise<{ mode?: string; goal?: string | string[] }>;
}) {
	const { mode, goal } = await searchParams;
	const prefill = typeof goal === "string" && goal.trim() && goal.length <= PLUGIN_TEACHING_GOAL_MAX_LENGTH && mode !== "practice" ? goal.trim() : undefined;
	return (
		<NewSession
			// A same-route navigation with a new goal must reset the draft state.
			key={prefill}
			initialText={prefill}
			initialConfigured={slotsConfigured(readSettingsRecord()?.models)}
			mode={mode === "practice" ? "practice" : "teach"}
		/>
	);
}

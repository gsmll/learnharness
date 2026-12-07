# Core patches (upstream PR candidates)

Both patches are additive to plugin API v1 and live on branch `core-patches`, one commit each.
Neither bumps a version. Until upstream releases them, a plugin that needs them must say so.

## Compatibility and `minAppVersion`

`minAppVersion` is checked against the host's app version, and these APIs ship in whichever
release first contains the commits. Until that release number is known:

- **startTeaching**: feature-detect and fall back, e.g.
  `if (typeof ctx.app.startTeaching === "function") await ctx.app.startTeaching({ goal }); else { copy goal; ctx.app.openHome(); }`.
  Without a fallback, set `minAppVersion` to the first release containing the patch.
- **dictation `language`**: older hosts silently ignore the extra prop (it cannot be feature-detected from
  a plugin), so dictation would use the global language. Set `minAppVersion` accordingly if the language is essential.
  On this fork the Mandarin plugin should therefore keep its current behavior as the fallback.

## 1. `ctx.app.startTeaching({ goal })`

**API** (`src/core/plugins.ts`, `PluginFrontendContext.app`):

```ts
startTeaching(options: { goal: string }): Promise<void>;
```

Opens the new-session draft (`/chat/new`) with `goal` prefilled in the composer. Nothing is created
or sent; the learner presses send, and only then is the session created (existing `startDraftSession` path).
Resolves once navigation is requested. Rejects with `TypeError` for a non-string or blank goal, `RangeError`
above `PLUGIN_TEACHING_GOAL_MAX_LENGTH` (2000 chars, trimmed), and `Error("Plugin is no longer active")`
after activation expiry. Prefill replaces any draft text already in the composer.

**Implementation:** `teachingSessionPath(goal)` (validation + `/chat/new?goal=<encoded>`) in `src/core/plugins.ts`;
`components/plugin-manager.ts` navigates through the existing host `navigate`; `app/chat/new/page.tsx` reads
`goal` (re-validated, ignored when invalid or in practice mode, never stored) and passes `initialText` to
`NewSession`, keyed by the goal so repeated calls reset state.

**Tests:** `tests/plugin-frontend.test.tsx` (encoding, validation, no navigation on invalid goals, expiry).
**In-app check (port 3201):** a throwaway plugin button called `startTeaching`; the browser landed on
`/chat/new?goal=...` with the composer containing the multi-line goal (`&`, quotes, `#`, newline intact), and
`GET /api/chats` stayed `{"chats":[]}`. A blank goal rejected with "Teaching goal must not be empty" without navigating.

**PR description draft**

> ### Add `ctx.app.startTeaching({ goal })`
> Plugins can open Home or an existing session, but cannot start a teaching session for a specific goal. This adds
> `startTeaching`, which navigates to the new-session draft with the goal prefilled. Consistent with "creating or opening
> never runs the agent", nothing is created or sent until the learner presses send. `/chat/new` accepts a `?goal=`
> prefill (capped at 2000 chars; invalid values ignored). Additive to API v1; docs, generated API reference and tests included.
> Plugins on older hosts should feature-detect `typeof ctx.app.startTeaching === "function"`.

## 2. `language` on `PluginDictationProps`

**API** (`src/core/plugin-ui.ts`):

```ts
interface PluginDictationProps { disabled?: boolean; language?: DictationLanguage; onTranscript: ... }
```

Applies to `mountDictation` and to `mountStandardComposer`'s `dictation` props. Overrides the Settings language for that
mount only (never writes Settings); unset follows Settings. `DictationLanguage` is a supported Deepgram Nova-3 code or `"multi"`.
Invalid values throw `TypeError` ("Dictation language must be a supported Deepgram Nova-3 code ...") from the mount or `update()`.
The language is read when recording starts, so an `update({ language })` applies to the next recording.

**Implementation:** after upstream's multi-engine dictation (#1190), `useDictation({ language })` takes the confirmed run
config from `confirmRecordingConfig()` and, for that run only, replaces `language` and sets `languageOverride: true`.
Deepgram reads it in `deepgramListenUrl`. The batch engines (OpenAI, Groq, custom) send it in `x-dictation-config`, and
`src/server/batch-stt.ts` `stillCurrent()` skips only the language comparison for a flagged config. Engine, Groq model
and custom server/model must still match Settings, so routing stays fail-closed. Parakeet ignores language as before.
`usePluginDictation` and both plugin composers forward the prop; validation via `isDictationLanguage` in
`components/plugin-ui-host.tsx` using the host's existing `validate` hook.

**Tests:** `tests/plugin-dictation.test.tsx` asserts the websocket URL carries `language=zh-CN` for the override, while core
dictation and an unset override still use the saved `en`. `tests/plugin-ui.test.tsx` covers rejection and update validation.
`tests/batch-stt.test.ts` asserts a flagged `zh-CN` override passes the staleness check and is sent as the `zh` hint, an
unflagged language mismatch still returns 409, and a flagged config with a changed engine/model still returns 409.
No live microphone check was possible; the URL and multipart form are verified in unit tests.

**PR description draft**

> ### Per-mount dictation language for plugin dictation
> A plugin teaching a specific language (e.g. Mandarin) wants dictation in that language without changing the learner's global
> setting. Adds optional `language` to `PluginDictationProps`; it overrides the Settings language for that mount only, validated
> with `isDictationLanguage`, and unset behaves exactly as before. Additive to API v1; docs, generated reference and tests included.

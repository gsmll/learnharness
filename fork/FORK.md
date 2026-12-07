# Fork maintenance

- `origin` = gsmll/learnharness (this fork), `upstream` = amosblomqvist/learnharness.
- All fork work lives in **new** paths: `plugins/mandarin/`, `plugins/grappling/`, `fork/`,
  and `.github/workflows/upstream-sync.yml`. Upstream never touches these, so merges are clean.
  The only exception is the two small core patches below, which are merged into `main` and
  should be sent upstream as PRs so the fork's core diff can go back to zero.
- The plugins are **community** plugins, not core plugins. Making them core would mean editing
  `core-plugins.json` and the hard-coded list in `tests/desktop-payload.test.ts`, and both are
  likely conflict points on merge.

## Pull upstream updates

```sh
git fetch upstream
git merge upstream/main     # or: git rebase upstream/main
npm ci && npm run plugins:setup
npm test
```

`.github/workflows/upstream-sync.yml` does this every week and opens a PR. You have to
enable Actions on the fork first. If an upstream commit edits `.github/workflows/*`, the
default token can't push it, so that week's sync has to be merged locally.

## Install the plugins

```sh
node fork/install-plugins.mjs                 # dev data dir: ./data/plugins
node fork/install-plugins.mjs "<plugins-dir>" # desktop app: the folder shown in Settings → Community plugins
```

Then open Settings → Community plugins, leave Restricted mode, Refresh, and enable
**Mandarin** and **Grappling**. Restart the app after rebuilding code that is already loaded.

## Core patches (merged into main)

Two additive plugin API v1 changes, committed on branch `core-patches` and merged into `main`.
Details and upstream PR drafts are in `fork/CORE-PATCHES.md`.

- `ctx.app.startTeaching({ goal })` opens `/chat/new` with the goal prefilled but not sent.
  "Teach me this" in Grappling and "Teach me this pattern" in Mandarin use it.
- `language` on dictation props sets the dictation language for a single mount. Converse uses `zh-CN`.

Both plugins check for these APIs before using them and fall back on hosts that lack them.
If upstream merges equivalent APIs, take upstream's version when resolving conflicts.
Still open: a mastery overlay hook on the native graph view (plan item M3).

## Fork-only config change

- `tsconfig.json` excludes `plugins/mandarin` and `plugins/grappling`. They are community plugins,
  not part of the host build, and have their own stricter tsconfigs. Including them made the
  Next build's type-check run out of memory on the 2 GB macOS runner. On a merge conflict, keep
  upstream's file and re-add these two `exclude` lines.
- `.github/workflows/fork-plugins.yml` typechecks, tests and builds both plugins instead.

## Generated file noise

`next build` rewrites `next-env.d.ts` to point at `.next/types`, and `next dev` points it back
at `.next/dev/types`. The committed form is upstream's dev form. Don't commit the build form.

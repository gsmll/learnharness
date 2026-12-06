# Fork maintenance

- `origin` = gsmll/learnharness (this fork), `upstream` = amosblomqvist/learnharness.
- All fork work lives in **new** paths: `plugins/mandarin/`, `plugins/grappling/`, `fork/`,
  and `.github/workflows/upstream-sync.yml`. Upstream never touches these, so merges are clean.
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

## Core patches

None so far. Candidates, to be sent as upstream PRs rather than kept as fork-only diffs:

1. A `language` prop on `PluginDictationProps`, so the Mandarin views can dictate in `zh-CN`
   without changing the global dictation language.
2. `ctx.app.startTeaching({ goal })`, so a "Teach me this" button on a map node can open a
   native teaching session with the goal already filled in. Today the plugin copies the goal
   and opens Home.
3. A mastery overlay hook on the native graph view (plan item M3).

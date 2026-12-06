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

Branch `core-patches` carries two upstream PR candidates (`startTeaching`, per-mount dictation `language`);
see `fork/CORE-PATCHES.md`. Still open: a mastery overlay hook on the native graph view (plan item M3).

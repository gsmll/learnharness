#!/usr/bin/env node
// Build and install the fork's community plugins into a plugins directory.
// Usage: node fork/install-plugins.mjs [plugins-dir] [plugin-id...]
// Default plugins-dir: $LH_DATA_DIR/plugins, else <repo>/data/plugins (dev).
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FORK_PLUGINS = ["mandarin", "grappling"];
const [dirArg, ...ids] = process.argv.slice(2);
const pluginsDir = path.resolve(dirArg || path.join(process.env.LH_DATA_DIR || path.join(root, "data"), "plugins"));
const selected = ids.length ? ids : FORK_PLUGINS;

const unknown = selected.filter(id => !FORK_PLUGINS.includes(id));
if (unknown.length) { console.error(`Unknown fork plugin(s): ${unknown.join(", ")}`); process.exit(2); }
fs.mkdirSync(pluginsDir, { recursive: true });

const npm = process.platform === "win32" ? "npm.cmd" : "npm";
function run(args, cwd) {
	const result = spawnSync(npm, args, { cwd, stdio: "inherit" });
	if (result.status !== 0) throw new Error(`${path.basename(cwd)}: npm ${args.join(" ")} failed`);
}
for (const id of selected) {
	const dir = path.join(root, "plugins", id);
	if (!fs.existsSync(path.join(dir, "package.json"))) { console.warn(`[fork] skip ${id}: not scaffolded yet`); continue; }
	// package.json depends on file:.sdk (gitignored); generate it first, like scripts/setup-plugins.mjs.
	const manifest = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
	if (typeof manifest.scripts?.sdk === "string" && !fs.existsSync(path.join(dir, ".sdk"))) run(["run", "sdk"], dir);
	if (!fs.existsSync(path.join(dir, "node_modules"))) run(["ci"], dir);
	run(["run", "build"], dir);
	const helper = spawnSync(process.execPath, [path.join(root, "scripts", "install-plugin-local.mjs"), pluginsDir], { cwd: dir, stdio: "inherit" });
	if (helper.status !== 0) throw new Error(`${id}: install failed`);
}
console.log(`[fork] installed into ${pluginsDir}. Refresh Settings → Community plugins, then enable.`);

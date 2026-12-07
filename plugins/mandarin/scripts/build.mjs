import * as fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = path.join(root, "dist");
try {
  if (fs.lstatSync(output).isSymbolicLink()) throw new Error("Refusing to build into a linked directory.");
  try { fs.lstatSync(path.join(output, "data")); throw new Error("Refusing to build over plugin data. Move it to a safe location first."); }
  catch (error) { if (error.code !== "ENOENT") throw error; }
} catch (error) { if (error.code !== "ENOENT") throw error; }
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });
const common = { bundle: true, target: "es2022", minify: true, legalComments: "eof", logLevel: "warning", absWorkingDir: root };
const frontend = await build({ ...common, entryPoints: { main: "src/main.ts" }, outdir: output, format: "esm", platform: "browser", splitting: true, chunkNames: "assets/[name]-[hash]", metafile: true });
await build({
  ...common, entryPoints: ["src/backend.ts"], outfile: path.join(output, "backend.cjs"), format: "cjs", platform: "node",
  // onnxruntime-web's Node entry is ESM and calls createRequire(import.meta.url). The host loads a CJS
  // backend, where import.meta is absent. esbuild's CJS output otherwise turns import.meta.url into an
  // empty object, so createRequire receives undefined. Give it a real file URL instead of __filename
  // (some loaders do not define __filename, and createRequire accepts either).
  define: { "import.meta.url": "__importMetaUrl" },
  banner: { js: 'const __importMetaUrl = require("url").pathToFileURL(__filename).href;' },
});
// onnxruntime-web loads its WASM backend from a URL. The plugin ships one dist/ and no node_modules,
// so the runtime binary and its loader are copied next to the other assets and wired by PhoneModel.
const ortAssets = path.join(output, "assets", "ort");
fs.mkdirSync(ortAssets, { recursive: true });
for (const file of ["ort-wasm-simd-threaded.wasm", "ort-wasm-simd-threaded.mjs"]) {
  fs.copyFileSync(path.join(root, "node_modules", "onnxruntime-web", "dist", file), path.join(ortAssets, file));
}
for (const [from, to] of [
  ["manifest.json", "manifest.json"], ["README.md", "README.md"], ["LICENSE", "LICENSE"], ["THIRD-PARTY.md", "THIRD-PARTY.md"],
  ["licenses/ARPHICPL.txt", "assets/licenses/ARPHICPL.txt"], ["licenses/LGPL-3.0.txt", "assets/licenses/LGPL-3.0.txt"],
]) {
  fs.mkdirSync(path.dirname(path.join(output, to)), { recursive: true });
  fs.copyFileSync(path.join(root, from), path.join(output, to));
}
// The trained tone classifier is a small JSON asset read by the backend (no native dependency).
if (fs.existsSync(path.join(root, "src", "speech", "tone-model.json"))) {
  fs.mkdirSync(path.join(output, "assets"), { recursive: true });
  fs.copyFileSync(path.join(root, "src", "speech", "tone-model.json"), path.join(output, "assets", "tone-model.json"));
}
// The host loads exactly one manifest stylesheet and does not serve relative @imports, so the
// widget CSS (owned separately in src/ui/speak.css) is concatenated into dist/styles.css here.
fs.writeFileSync(path.join(output, "styles.css"), `${fs.readFileSync(path.join(root, "src/styles.css"), "utf8")}\n${fs.readFileSync(path.join(root, "src/ui/speak.css"), "utf8")}`);
// Keep dependency attribution and the full licenses of every JS package actually
// included in the browser bundle. No node_modules or source tree ships at runtime.
const packages = new Map();
for (const input of Object.keys(frontend.metafile.inputs)) {
  if (!input.includes("node_modules/")) continue;
  let directory = path.dirname(path.resolve(root, input));
  while (directory !== path.dirname(directory)) {
    const manifest = path.join(directory, "package.json");
    if (fs.existsSync(manifest)) {
      const pkg = JSON.parse(fs.readFileSync(manifest, "utf8"));
      if (pkg.name) {
        const licenses = fs.readdirSync(directory).filter(name => /^(licen[sc]e|copying)(\.|$)/i.test(name));
        packages.set(`${pkg.name}@${pkg.version}`, `${pkg.name}@${pkg.version} (${pkg.license ?? "see license"})\n${licenses.map(name => fs.readFileSync(path.join(directory, name), "utf8")).join("\n")}`);
        break;
      }
    }
    directory = path.dirname(directory);
  }
}
fs.writeFileSync(path.join(output, "THIRD-PARTY-LICENSES.txt"), [...packages.values()].join("\n\n----------------------------------------\n\n") + "\n");
const files = Object.entries(frontend.metafile.outputs);
console.log(`Built ${output}`);
console.log(`Browser entry: ${files.find(([name]) => name.endsWith("/main.js"))?.[1].bytes ?? 0} bytes; ${files.length} JS files; total ${files.reduce((sum, [, data]) => sum + data.bytes, 0)} bytes.`);

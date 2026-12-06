/** Explicit, pinned downloads of the full datasets into ctx.dataDirectory/datasets. Node-only.
 * Every download is size-bounded and, where upstream is immutable, hash-verified. The renderer never
 * fetches remote URLs: it asks the backend, which serves cached data over ctx.handle. */
import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";
import { parseCedict, parseMmh, readTar, type CedictEntry, type CharInfo, type HskEntry } from "./catalog.ts";
import type { DatasetId, DatasetStatus } from "./types.ts";

export type FetchLike = (url: string, init?: { signal?: AbortSignal }) => Promise<Response>;

const MMH_COMMIT = "bddc96d41bef78427ed0e034e9f7e31d71fd1b92";
const HSK_COMMIT = "7ac65bf1a6387d35f1ade478906172a19311c7f9";

interface HskFile { level: number; url: string; sha256: string; min: number; max: number }
// [level, sha256 of the pinned file, byte size]
const HSK_PINS: [number, string, number][] = [
	[1, "cdb8560e6f9bd13ae74f7878f2992c3129c7c416e619525e48f40847771c1ce1", 140204],
	[2, "8eb7429f07045a68541bdb7471953f342b065245c0e8b62bdc2cac2ded043fa0", 190439],
	[3, "72253ac0b57fbcac45b76b1a34ed28ab3df57942bf7533e8c03870b7c8708226", 235876],
	[4, "16f0c1fb08b580ed5528c5c7b950637f67eaf913adc844fdf84647f37936a86c", 235546],
	[5, "50570d10168a2708b9b6b5f6cc5dbea266567b11b72c6a1541dea071b90dedb1", 249373],
	[6, "d8a4ab2234ecc682b64fc576cd7675c1ca0683c8160f25b0fe75d817ac25cdcc", 270401],
	[7, "d486d16ea14cb765708c019c5ebff279342fe1d73a0c613bae7dee5322fde08e", 1333895],
];
export const HSK_FILES: HskFile[] = HSK_PINS.map(([level, sha256, size]) => ({
	level, sha256, min: Math.floor(size * 0.9), max: Math.ceil(size * 1.1),
	url: `https://raw.githubusercontent.com/drkameleon/complete-hsk-vocabulary/${HSK_COMMIT}/wordlists/exclusive/new/${level}.min.json`,
}));

export const DATASET_INFO: Record<DatasetId, { name: string; license: string; url: string; approxBytes: number }> = {
	"mmh-dictionary": {
		name: "Make Me a Hanzi dictionary", license: "LGPL-3.0-or-later (dictionary.txt; derived from Unihan and cjklib)",
		url: `https://raw.githubusercontent.com/skishore/makemeahanzi/${MMH_COMMIT}/dictionary.txt`, approxBytes: 2_570_140,
	},
	cedict: {
		name: "CC-CEDICT", license: "CC BY-SA 4.0 (MDBG / CC-CEDICT contributors)",
		url: "https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz", approxBytes: 4_000_000,
	},
	hsk3: {
		name: "HSK 3.0 word lists (levels 1–7)", license: "MIT (drkameleon/complete-hsk-vocabulary); word lists follow the official HSK 3.0 syllabus",
		url: `https://github.com/drkameleon/complete-hsk-vocabulary/tree/${HSK_COMMIT}/wordlists/exclusive/new`, approxBytes: 2_500_000,
	},
	"hanzi-strokes": {
		name: "Hanzi Writer stroke data", license: "Arphic Public License (hanzi-writer-data 2.0.1, derived from Make Me a Hanzi graphics)",
		url: "https://registry.npmjs.org/hanzi-writer-data/-/hanzi-writer-data-2.0.1.tgz", approxBytes: 13_484_680,
	},
};

const STROKES_INTEGRITY = "sha512-nbQwM+MaryGoq7pBMIZLCd3lFq03nXuJuwku1+6UbjL58uU+9OULVcMkoNvNuJSoIV7f1bbPRfD4D/LQa5S7qg==";
const MMH_SHA256 = "744bb05d5b0742e9ee35c37791f94d56a173349b3367569e7ca11e510364d203";

export class DatasetError extends Error {}

async function fetchBytes(fetchImpl: FetchLike, url: string, bounds: { min: number; max: number }, signal?: AbortSignal): Promise<Buffer> {
	const response = await fetchImpl(url, { signal });
	if (!response.ok) throw new DatasetError(`${url}: HTTP ${response.status}`);
	const declared = Number(response.headers.get("content-length") ?? 0);
	if (declared && declared > bounds.max) throw new DatasetError(`${url}: declared size ${declared} exceeds the ${bounds.max}-byte limit`);
	const chunks: Buffer[] = [];
	let total = 0;
	if (response.body) {
		for await (const chunk of response.body as unknown as AsyncIterable<Uint8Array>) {
			total += chunk.length;
			if (total > bounds.max) throw new DatasetError(`${url}: more than ${bounds.max} bytes received`);
			chunks.push(Buffer.from(chunk));
		}
	}
	if (total < bounds.min) throw new DatasetError(`${url}: only ${total} bytes received (expected at least ${bounds.min})`);
	return Buffer.concat(chunks);
}

const sha256 = (data: Buffer) => createHash("sha256").update(data).digest("hex");

function writeAtomic(file: string, data: string | Buffer): void {
	fs.mkdirSync(path.dirname(file), { recursive: true });
	const temp = `${file}.${process.pid}.tmp`;
	fs.writeFileSync(temp, data);
	fs.renameSync(temp, file);
}

export interface DatasetMeta { installedAt: string; bytes: number; count?: number }

export class Datasets {
	readonly directory: string;
	private state = new Map<DatasetId, { state: DatasetStatus["state"]; error?: string }>();
	private caches: { cedict?: CedictEntry[]; mmh?: Map<string, CharInfo>; hsk?: Map<number, HskEntry[]> } = {};
	constructor(dataDirectory: string, private readonly options: { fetch?: FetchLike; now?: () => Date; onChange?: (status: DatasetStatus) => void } = {}) {
		this.directory = path.join(dataDirectory, "datasets");
	}

	private metaFile(id: DatasetId) { return path.join(this.directory, `${id}.meta.json`); }
	meta(id: DatasetId): DatasetMeta | undefined {
		try { return JSON.parse(fs.readFileSync(this.metaFile(id), "utf8")) as DatasetMeta; } catch { return undefined; }
	}
	status(): DatasetStatus[] {
		return (Object.keys(DATASET_INFO) as DatasetId[]).map(id => {
			const meta = this.meta(id), runtime = this.state.get(id);
			return { id, ...DATASET_INFO[id], installed: !!meta, ...(meta ? { installedAt: meta.installedAt, bytes: meta.bytes, ...(meta.count !== undefined ? { count: meta.count } : {}) } : {}), state: runtime?.state ?? "idle", ...(runtime?.error ? { error: runtime.error } : {}) };
		});
	}
	private set(id: DatasetId, state: DatasetStatus["state"], error?: string) {
		this.state.set(id, { state, ...(error ? { error } : {}) });
		this.options.onChange?.(this.status().find(s => s.id === id)!);
	}

	async download(id: DatasetId, signal?: AbortSignal): Promise<DatasetStatus> {
		if (!(id in DATASET_INFO)) throw new DatasetError(`Unknown dataset: ${id}`);
		if (this.state.get(id)?.state === "downloading") throw new DatasetError(`${id} is already downloading`);
		this.set(id, "downloading");
		try {
			const fetchImpl = this.options.fetch ?? (fetch as FetchLike);
			const meta = await this.install(id, fetchImpl, signal);
			writeAtomic(this.metaFile(id), JSON.stringify(meta));
			delete this.caches.cedict; delete this.caches.mmh; delete this.caches.hsk;
			this.set(id, "idle");
		} catch (error) {
			this.set(id, "error", error instanceof Error ? error.message : String(error));
			throw error;
		}
		return this.status().find(s => s.id === id)!;
	}

	private async install(id: DatasetId, fetchImpl: FetchLike, signal?: AbortSignal): Promise<DatasetMeta> {
		const now = (this.options.now ?? (() => new Date()))().toISOString();
		switch (id) {
			case "mmh-dictionary": {
				const data = await fetchBytes(fetchImpl, DATASET_INFO[id].url, { min: 2_000_000, max: 4_000_000 }, signal);
				if (sha256(data) !== MMH_SHA256) throw new DatasetError("Make Me a Hanzi dictionary failed its integrity check");
				const map = parseMmh(data.toString("utf8"));
				if (map.size < 9000) throw new DatasetError(`Make Me a Hanzi dictionary parsed to only ${map.size} characters`);
				writeAtomic(path.join(this.directory, "mmh-dictionary.txt"), data);
				return { installedAt: now, bytes: data.length, count: map.size };
			}
			case "cedict": {
				const gz = await fetchBytes(fetchImpl, DATASET_INFO[id].url, { min: 2_000_000, max: 10_000_000 }, signal);
				const text = zlib.gunzipSync(gz, { maxOutputLength: 60_000_000 }).toString("utf8");
				if (!text.startsWith("# CC-CEDICT")) throw new DatasetError("Downloaded file is not CC-CEDICT");
				const entries = parseCedict(text);
				if (entries.length < 100_000) throw new DatasetError(`CC-CEDICT parsed to only ${entries.length} entries`);
				writeAtomic(path.join(this.directory, "cedict.txt"), text);
				return { installedAt: now, bytes: Buffer.byteLength(text), count: entries.length };
			}
			case "hsk3": {
				const levels: Record<string, HskEntry[]> = {};
				let bytes = 0, count = 0;
				for (const file of HSK_FILES) {
					const data = await fetchBytes(fetchImpl, file.url, { min: file.min, max: file.max }, signal);
					if (sha256(data) !== file.sha256) throw new DatasetError(`HSK level ${file.level} failed its integrity check`);
					const list = JSON.parse(data.toString("utf8")) as HskEntry[];
					if (!Array.isArray(list) || list.length < 100) throw new DatasetError(`HSK level ${file.level} is malformed`);
					levels[file.level] = list; bytes += data.length; count += list.length;
				}
				writeAtomic(path.join(this.directory, "hsk3.json"), JSON.stringify(levels));
				return { installedAt: now, bytes, count };
			}
			case "hanzi-strokes": {
				const tgz = await fetchBytes(fetchImpl, DATASET_INFO[id].url, { min: 8_000_000, max: 24_000_000 }, signal);
				const integrity = "sha512-" + createHash("sha512").update(tgz).digest("base64");
				if (integrity !== STROKES_INTEGRITY) throw new DatasetError("Stroke data failed its integrity check");
				const tar = zlib.gunzipSync(tgz, { maxOutputLength: 120_000_000 });
				const dir = path.join(this.directory, "strokes");
				fs.mkdirSync(dir, { recursive: true });
				let count = 0;
				for (const [name, data] of readTar(tar)) {
					const m = /^package\/(.)\.json$/u.exec(name);
					if (!m) continue;
					JSON.parse(data.toString("utf8")); // reject malformed entries before writing
					writeAtomic(path.join(dir, `${m[1]!.codePointAt(0)!.toString(16)}.json`), data);
					count++;
				}
				if (count < 8000) throw new DatasetError(`Stroke archive held only ${count} characters`);
				return { installedAt: now, bytes: tar.length, count };
			}
		}
	}

	// ---- lazy accessors -----------------------------------------------------------------------
	cedict(): CedictEntry[] | null {
		if (!this.meta("cedict")) return null;
		return this.caches.cedict ??= parseCedict(fs.readFileSync(path.join(this.directory, "cedict.txt"), "utf8"));
	}
	mmh(): Map<string, CharInfo> | null {
		if (!this.meta("mmh-dictionary")) return null;
		return this.caches.mmh ??= parseMmh(fs.readFileSync(path.join(this.directory, "mmh-dictionary.txt"), "utf8"));
	}
	hsk(): Map<number, HskEntry[]> | null {
		if (!this.meta("hsk3")) return null;
		if (!this.caches.hsk) {
			const raw = JSON.parse(fs.readFileSync(path.join(this.directory, "hsk3.json"), "utf8")) as Record<string, HskEntry[]>;
			this.caches.hsk = new Map(Object.entries(raw).map(([k, v]) => [Number(k), v]));
		}
		return this.caches.hsk;
	}
	/** Stroke graphics for one character from the downloaded pack, or null. */
	downloadedStrokes(char: string): unknown | null {
		const code = char.codePointAt(0);
		if (code === undefined) return null;
		try { return JSON.parse(fs.readFileSync(path.join(this.directory, "strokes", `${code.toString(16)}.json`), "utf8")); } catch { return null; }
	}
}

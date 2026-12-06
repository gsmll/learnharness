import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "node:test";
import { MAX_TEXT_CHARS, Tts, VOICE_NAMES, sanitizeSpeechText, type Exec } from "../src/tts.ts";

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "mandarin-tts-"));
const DEFAULTS = { voice: "Tingting", rate: 150 };

/** Fake say/afconvert: records argv and writes plausible files. */
function fakeExec(size = 20000) {
	const calls: { file: string; args: string[]; text?: string }[] = [];
	const exec: Exec = async (file, args) => {
		const call: { file: string; args: string[]; text?: string } = { file, args };
		if (file.endsWith("say") && args[0] !== "-v" || (file.endsWith("say") && args[1] === "?")) { calls.push(call); return { stdout: "Tingting zh_CN # x\nEddy (Chinese (China mainland)) zh_CN # x\nFlo (Chinese (China mainland)) zh_TW # x" }; }
		if (file.endsWith("say")) { call.text = fs.readFileSync(args[args.indexOf("-f") + 1]!, "utf8"); fs.writeFileSync(args[args.indexOf("-o") + 1]!, Buffer.alloc(size)); }
		else fs.writeFileSync(args[args.length - 1]!, Buffer.alloc(size, 1));
		calls.push(call);
		return { stdout: "" };
	};
	return { exec, calls };
}

test("text sanitising strips speech commands and rejects empties and overlong input", () => {
	assert.equal(sanitizeSpeechText("你好 [[volm 0.1]] 吗"), "你好 吗");
	assert.equal(sanitizeSpeechText(" a\u0000b  c "), "a b c");
	assert.throws(() => sanitizeSpeechText("   "), /empty/);
	assert.throws(() => sanitizeSpeechText("字".repeat(MAX_TEXT_CHARS + 1)), /longer/);
	assert.throws(() => sanitizeSpeechText(5), /string/);
});

test("say/afconvert run via argv without a shell; text goes through a temp file, never argv", async () => {
	const { exec, calls } = fakeExec();
	const tts = new Tts(tmp(), { exec, platform: "darwin", tmpdir: tmp() });
	const evil = '-v x; touch /tmp/pwned `id` $(id) "quoted"';
	const reply = await tts.speak({ text: evil, voice: "Eddy", rate: 130 }, DEFAULTS);
	assert.equal(reply.mime, "audio/wav");
	assert.equal(reply.cached, false);
	assert.equal(calls.length, 2);
	const [say, convert] = calls as [typeof calls[0], typeof calls[0]];
	assert.equal(say.file, "/usr/bin/say");
	assert.deepEqual(say.args.slice(0, 4), ["-v", VOICE_NAMES.Eddy, "-r", "130"]);
	assert.equal(say.args[4], "-f");
	assert.ok(say.args.every(a => !a.includes("touch")), "text never appears in argv");
	assert.equal(say.text, evil);
	assert.equal(convert.file, "/usr/bin/afconvert");
	assert.deepEqual(convert.args.slice(0, 3), ["-f", "WAVE", "-d"]);
	assert.equal(VOICE_NAMES.Eddy, "Eddy (Chinese (China mainland))");
	assert.equal(VOICE_NAMES.Tingting, "Tingting");
});

test("results are cached by hash; temp files are removed; different voice or rate misses", async () => {
	const { exec, calls } = fakeExec();
	const scratch = tmp(), data = tmp();
	const tts = new Tts(data, { exec, platform: "darwin", tmpdir: scratch });
	const a = await tts.speak({ text: "你好" }, DEFAULTS);
	const b = await tts.speak({ text: "你好" }, DEFAULTS);
	assert.equal(b.cached, true);
	assert.equal(a.base64, b.base64);
	assert.equal(calls.length, 2, "second call did not run say");
	await tts.speak({ text: "你好" }, { voice: "Tingting", rate: 100 });
	await tts.speak({ text: "你好", voice: "Flo" }, DEFAULTS);
	assert.equal(calls.length, 6);
	assert.deepEqual(fs.readdirSync(scratch), [], "no temp files left");
	assert.equal(fs.readdirSync(path.join(data, "tts")).filter(f => f.endsWith(".wav")).length, 3);
});

test("unknown voices, non-macOS platforms and silent output are refused", async () => {
	const { exec } = fakeExec();
	await assert.rejects(new Tts(tmp(), { exec, platform: "darwin" }).speak({ text: "好", voice: "Samantha" }, DEFAULTS), /Unknown voice/);
	const linux = new Tts(tmp(), { exec, platform: "linux" });
	assert.equal(linux.available, false);
	await assert.rejects(linux.speak({ text: "好" }, DEFAULTS), /macOS/);
	assert.deepEqual(await linux.installedVoices(), []);
	const silent = new Tts(tmp(), { exec: fakeExec(100).exec, platform: "darwin", tmpdir: tmp() });
	await assert.rejects(silent.speak({ text: "好" }, DEFAULTS), /produced no audio/);
	assert.ok(!fs.existsSync(path.join(silent.cacheDirectory)) || fs.readdirSync(silent.cacheDirectory).length === 0, "silence is not cached");
});

test("installed voices come from the system list, zh_CN only", async () => {
	const tts = new Tts(tmp(), { exec: fakeExec().exec, platform: "darwin" });
	assert.deepEqual(await tts.installedVoices(), ["Tingting", "Eddy"]);
});

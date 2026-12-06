/** Pure helpers for clips: URL classification and time parsing. */
export type ClipSource =
  | { kind: "youtube"; videoId: string }
  | { kind: "video"; url: string }
  | { kind: "file"; path: string };

const YT_ID = /^[A-Za-z0-9_-]{11}$/;

export function classifyClipUrl(raw: string): ClipSource | null {
  const url = raw.trim();
  if (/^(file:\/\/|\/)/.test(url)) return { kind: "file", path: url.replace(/^file:\/\//, "") };
  let u: URL;
  try { u = new URL(url); } catch { return null; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = u.hostname.replace(/^www\./, "");
  if (host === "youtu.be") { const id = u.pathname.slice(1); return YT_ID.test(id) ? { kind: "youtube", videoId: id } : null; }
  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    const id = u.searchParams.get("v") ?? u.pathname.match(/^\/(?:embed|shorts|live)\/([^/?]+)/)?.[1] ?? "";
    return YT_ID.test(id) ? { kind: "youtube", videoId: id } : null;
  }
  return { kind: "video", url };
}

/** "75", "1:15" or "1:02:03" to seconds; null when invalid. */
export function parseTime(text: string): number | null {
  const t = text.trim();
  if (!t) return null;
  if (/^\d+(\.\d+)?$/.test(t)) return Number(t);
  const m = t.match(/^(?:(\d+):)?(\d{1,2}):(\d{1,2}(?:\.\d+)?)$/);
  if (!m) return null;
  return Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}
export function parseTimes(text: string): number[] | null {
  const parts = text.split(/[,\s]+/).filter(Boolean);
  const out: number[] = [];
  for (const p of parts) { const n = parseTime(p); if (n === null) return null; out.push(n); }
  return out;
}
export function formatTime(seconds: number): string {
  const s = Math.floor(seconds);
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}

/** Index of the next pause point that has not fired yet at `time`, or -1. */
export function duePause(pauses: readonly number[], fired: ReadonlySet<number>, time: number): number {
  for (let i = 0; i < pauses.length; i++) if (!fired.has(i) && time >= pauses[i]!) return i;
  return -1;
}

/** Parse a YouTube iframe postMessage payload into the current playback time, if present. */
export function youtubeTime(data: unknown): number | null {
  let msg: unknown = data;
  if (typeof data === "string") { try { msg = JSON.parse(data); } catch { return null; } }
  if (!msg || typeof msg !== "object") return null;
  const info = "info" in msg ? msg.info : undefined;
  if (info && typeof info === "object" && "currentTime" in info && typeof info.currentTime === "number") return info.currentTime;
  return null;
}

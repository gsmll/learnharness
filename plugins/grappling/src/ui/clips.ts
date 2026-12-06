import { classifyClipUrl, duePause, formatTime, parseTime, parseTimes, youtubeTime } from "../clips.ts";
import type { Clip } from "../types.ts";
import { App, mountButton } from "./app.ts";
import { h } from "./dom.ts";

/** Clips pinned to a graph id, with an add form and pause-and-predict playback in a dialog. */
export function clipsSection(app: App, id: string, signal: AbortSignal): HTMLElement {
  const wrap = h("div", { class: "gr-clips" });
  const listEl = h("div", { class: "gr-list" });
  const form = h("form", { class: "gr-clip-form" });
  wrap.append(listEl, form);

  const render = () => {
    listEl.replaceChildren();
    const clips = app.clips.filter(c => c.target === id);
    if (!clips.length) listEl.append(h("p", { class: "gr-muted", text: "No clips pinned here yet." }));
    for (const c of clips) {
      const row = h("div", { class: "gr-clip-row" });
      row.append(h("span", { class: "gr-clip-title", text: c.title }), h("span", { class: "gr-muted", text: `${formatTime(c.start)}${c.end !== undefined ? `–${formatTime(c.end)}` : ""}${c.pauses.length ? ` · pauses ${c.pauses.map(formatTime).join(", ")}` : ""}` }));
      const play = h("span"), remove = h("span");
      row.append(play, remove);
      mountButton(app, play, { label: "Play", size: "xs", variant: "secondary", onClick: () => openPlayer(app, c, signal) }, signal);
      mountButton(app, remove, { label: "Remove", size: "xs", variant: "ghost", onClick: async () => { await app.ctx.call("clips.remove", { id: c.id }); await app.refresh(); render(); } }, signal);
      listEl.append(row);
    }
  };
  render();

  const field = (label: string, placeholder: string) => {
    const input = h("input", { attrs: { type: "text", placeholder, "aria-label": label } });
    form.append(h("label", { class: "gr-field" }, h("span", { text: label }), input));
    return input;
  };
  const title = field("Title", "e.g. S-mount armbar finish");
  const url = field("YouTube or video URL, or a local file path", "https://youtu.be/…");
  const start = field("Start", "0:00");
  const end = field("End (optional)", "1:30");
  const pauses = field("Pause-and-predict at (optional, comma separated)", "0:42, 1:05");
  const error = h("p", { class: "gr-error", attrs: { role: "alert" } });
  const submitHost = h("span");
  form.append(error, submitHost);
  mountButton(app, submitHost, {
    label: "Pin clip", size: "sm", variant: "outline",
    onClick: async () => {
      error.textContent = "";
      const s = start.value.trim() ? parseTime(start.value) : 0;
      const e = end.value.trim() ? parseTime(end.value) : undefined;
      const p = parseTimes(pauses.value);
      if (s === null || e === null || p === null) { error.textContent = "Times use seconds, m:ss or h:mm:ss."; return; }
      if (!classifyClipUrl(url.value)) { error.textContent = "Use a YouTube link, a direct http(s) video URL, or an absolute local path."; return; }
      try {
        await app.ctx.call("clips.add", { target: id, title: title.value, url: url.value.trim(), start: s, ...(e !== undefined ? { end: e } : {}), pauses: p });
        title.value = url.value = start.value = end.value = pauses.value = "";
        await app.refresh();
        render();
      } catch (err) { error.textContent = err instanceof Error ? err.message : String(err); }
    },
  }, signal);
  form.addEventListener("submit", ev => ev.preventDefault());
  return wrap;
}

/** Pause-and-predict playback. YouTube is driven through the iframe postMessage protocol (no script load). */
export function openPlayer(app: App, clip: Clip, signal: AbortSignal): void {
  const source = classifyClipUrl(clip.url);
  app.ctx.ui.openSurface({
    background: "opaque",
    title: `Clip: ${clip.title}`,
    content: (container, contentSignal) => {
      const root = h("div", { class: "gr-player" });
      container.append(root);
      root.append(h("h3", { text: clip.title }), h("p", { class: "gr-muted", text: clip.pauses.length ? "The clip pauses at each marked moment. Predict the next adjustment before it plays on." : "No pause points set: plain playback." }));
      const stage = h("div", { class: "gr-player-stage" });
      const predict = h("div", { class: "gr-predict", attrs: { hidden: "" } });
      root.append(predict, stage);
      const fired = new Set<number>();
      let control: { pause(): void; play(): void; dispose(): void } | null = null;

      const showPredict = (index: number) => {
        control?.pause();
        fired.add(index);
        predict.removeAttribute("hidden");
        predict.replaceChildren(h("h4", { text: `Paused at ${formatTime(clip.pauses[index]!)}: what happens next?` }),
          h("p", { class: "gr-muted", text: "Say or type the adjustment: what is the opponent doing, what is exposed, what do you change? Optional." }));
        const area = h("textarea", { attrs: { rows: "3", "aria-label": "Your prediction (optional)" } });
        const dictHost = h("div");
        predict.append(area, dictHost);
        const dictation = app.ctx.ui.mountDictation(dictHost, { onTranscript: text => { area.value += (area.value ? " " : "") + text; } }, { signal: contentSignal });
        const row = h("div", { class: "gr-actions" });
        const hit = h("span"), miss = h("span"), skip = h("span");
        row.append(hit, miss, skip);
        predict.append(row);
        const resume = async (rating: 0 | 1 | 3) => {
          dictation.cancel();
          if (rating) await app.ctx.call("mastery.review", { id: clip.target, rating, kind: "review" }).catch(() => undefined);
          if (rating) await app.refresh();
          predict.setAttribute("hidden", "");
          control?.play();
        };
        mountButton(app, hit, { label: "Played on: I predicted it", size: "sm", variant: "default", onClick: () => resume(3) }, contentSignal);
        mountButton(app, miss, { label: "Played on: I missed it", size: "sm", variant: "outline", onClick: () => resume(1) }, contentSignal);
        mountButton(app, skip, { label: "Just continue", size: "sm", variant: "ghost", onClick: () => resume(0) }, contentSignal);
      };
      const check = (time: number) => {
        const i = duePause(clip.pauses, fired, time);
        if (i >= 0) showPredict(i);
      };

      if (source?.kind === "youtube") {
        const params = new URLSearchParams({ enablejsapi: "1", start: String(Math.floor(clip.start)), rel: "0", modestbranding: "1", origin: location.origin });
        if (clip.end !== undefined) params.set("end", String(Math.ceil(clip.end)));
        const frame = h("iframe", { class: "gr-iframe", attrs: { src: `https://www.youtube.com/embed/${source.videoId}?${params}`, allow: "autoplay; encrypted-media; picture-in-picture", allowfullscreen: "", title: clip.title, referrerpolicy: "strict-origin-when-cross-origin" } });
        stage.append(frame);
        const post = (func: string) => frame.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args: [] }), "https://www.youtube.com");
        const onMessage = (ev: MessageEvent) => {
          if (ev.source !== frame.contentWindow) return;
          const t = youtubeTime(ev.data);
          if (t !== null) check(t);
        };
        window.addEventListener("message", onMessage);
        frame.addEventListener("load", () => frame.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "https://www.youtube.com"));
        control = { pause: () => post("pauseVideo"), play: () => post("playVideo"), dispose: () => window.removeEventListener("message", onMessage) };
        stage.append(h("p", { class: "gr-muted", text: "If the player shows an error, the embed is blocked in this environment: open the link in your browser instead." }), h("a", { attrs: { href: clip.url, target: "_blank", rel: "noopener noreferrer" }, text: "Open on YouTube" }));
      } else if (source?.kind === "video" || source?.kind === "file") {
        const video = h("video", { class: "gr-video", attrs: { controls: "", playsinline: "" } });
        stage.append(video);
        if (source.kind === "video") video.src = clip.url;
        else {
          const pick = h("input", { attrs: { type: "file", accept: "video/*", "aria-label": "Choose the local video file" } });
          stage.append(h("p", { class: "gr-muted", text: `Local file (${source.path}): choose it to play it. The plugin never uploads it.` }), pick);
          pick.addEventListener("change", () => { const f = pick.files?.[0]; if (f) video.src = URL.createObjectURL(f); });
        }
        video.addEventListener("loadedmetadata", () => { video.currentTime = clip.start; });
        video.addEventListener("timeupdate", () => {
          if (clip.end !== undefined && video.currentTime >= clip.end) { video.pause(); return; }
          check(video.currentTime);
        });
        control = { pause: () => video.pause(), play: () => { void video.play(); }, dispose: () => { video.pause(); if (video.src.startsWith("blob:")) URL.revokeObjectURL(video.src); } };
      } else {
        stage.append(h("p", { class: "gr-error", text: "This clip's URL could not be played." }));
      }
      return () => { control?.dispose(); root.remove(); };
    },
  }, { signal });
}

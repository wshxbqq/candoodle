"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import DrawPadModal from "./DrawPadModal";
import { path, t, type Kind, type Lang } from "@/lib/site";

type Phase = "idle" | "submitting" | "auditing" | "generating" | "parsing" | "captioning" | "rejected" | "failed";

interface Example { label: string; hint: string; text: string; glyph: string; tag: string }

const EXAMPLES: Record<Lang, Record<Kind, Example[]>> = {
  zh: {
    fourier: [
      { label: "一只猫的侧影", hint: "经典傅里叶演示", text: "一只蜷着睡觉的猫的侧影", tag: "ORGANIC", glyph: "M4 26c4-9 12-13 20-11 7 2 12 8 13 15M20 15c-1-4 1-7 4-8" },
      { label: "心电图", hint: "连续时域跳变", text: "一段心电图波形，带明显的 QRS 尖峰", tag: "PULSE", glyph: "M2 20h6l3-9 4 18 3-11 3 4h7" },
      { label: "一个签名", hint: "手写连通性最强", text: "一个连笔的英文签名，行云流水", tag: "VECTOR", glyph: "M3 24c6-14 9-6 12-12 3 10 6-4 10 6 2 4 5 2 7 0" },
      { label: "一棵树", hint: "枝干天然适合折线", text: "一棵树的轮廓，树干分叉出枝桠", tag: "ARCH", glyph: "M20 4v22M20 12l-8-6M20 18l8-6M20 9l-6-4" },
    ],
    kline: [
      { label: "周星驰", hint: "从跑龙套到喜剧之王", text: "周星驰", tag: "COMEDY", glyph: "" },
      { label: "梵高", hint: "生前潦倒，身后封神", text: "文森特·梵高", tag: "ART", glyph: "" },
      { label: "乔布斯", hint: "被逐出再归来", text: "史蒂夫·乔布斯", tag: "TECH", glyph: "" },
      { label: "自己写一段", hint: "贴一段生平即可", text: "", tag: "CUSTOM", glyph: "" },
    ],
  },
  en: {
    fourier: [
      { label: "A sleeping cat", hint: "The classic demo", text: "the silhouette of a sleeping curled-up cat", tag: "ORGANIC", glyph: "M4 26c4-9 12-13 20-11 7 2 12 8 13 15M20 15c-1-4 1-7 4-8" },
      { label: "An ECG trace", hint: "Continuous time-domain jump", text: "an ECG heartbeat trace with a sharp QRS spike", tag: "PULSE", glyph: "M2 20h6l3-9 4 18 3-11 3 4h7" },
      { label: "A signature", hint: "Strongest handwriting feel", text: "a flowing cursive signature", tag: "VECTOR", glyph: "M3 24c6-14 9-6 12-12 3 10 6-4 10 6 2 4 5 2 7 0" },
      { label: "A tree", hint: "Branches love polylines", text: "the silhouette of a tree with branching limbs", tag: "ARCH", glyph: "M20 4v22M20 12l-8-6M20 18l8-6M20 9l-6-4" },
    ],
    kline: [
      { label: "Charlie Chaplin", hint: "Poverty to legend", text: "Charlie Chaplin", tag: "COMEDY", glyph: "" },
      { label: "Vincent van Gogh", hint: "Unknown in life", text: "Vincent van Gogh", tag: "ART", glyph: "" },
      { label: "Steve Jobs", hint: "Exiled, then returned", text: "Steve Jobs", tag: "TECH", glyph: "" },
      { label: "Write your own", hint: "Paste a short bio", text: "", tag: "CUSTOM", glyph: "" },
    ],
  },
};

const STAGE_COPY: Record<Lang, Record<string, string>> = {
  zh: { auditing: "内容检查中", generating: "正在理解你的描述", parsing: "正在整理折线", captioning: "正在写解说" },
  en: { auditing: "Checking content", generating: "Understanding your description", parsing: "Assembling strokes", captioning: "Writing captions" },
};

async function compressImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("read failed"));
    reader.readAsDataURL(file);
  });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("decode failed"));
    el.src = dataUrl;
  });
  const max = 1024;
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  if (scale === 1 && dataUrl.length < 900_000) return dataUrl;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.86);
}

export default function Workbench({ lang, kind }: { lang: Lang; kind: Kind }) {
  const d = t(lang);
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("idle");
  const [text, setText] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [stage, setStage] = useState<string>("auditing");
  const [logs, setLogs] = useState<string[]>([]);
  const [live, setLive] = useState<{ id: string; kind: string; title: string; started: number; seconds: number }[]>([]);
  const [drawOpen, setDrawOpen] = useState(false);
  const startRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const textRef = useRef<HTMLTextAreaElement | null>(null);

  const busy = ["submitting", "auditing", "generating", "parsing", "captioning"].includes(phase);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch("/api/live", { cache: "no-store" });
        const json = (await res.json()) as { live?: Omit<(typeof live)[number], "seconds">[] };
        if (alive) {
          setLive((json.live ?? []).map((item) => ({
            ...item,
            seconds: Math.max(1, Math.round(Date.now() / 1000 - item.started)),
          })));
        }
      } catch { /* ignore */ }
    };
    load();
    const id = setInterval(load, 6000);
    return () => { alive = false; clearInterval(id); };
  }, []);

  useEffect(() => {
    if (!busy) { if (timerRef.current) clearInterval(timerRef.current); timerRef.current = null; return; }
    startRef.current = Date.now();
    timerRef.current = setInterval(() => setElapsed(Date.now() - startRef.current), 100);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [busy]);

  useEffect(() => {
    if (!busy) return;
    const handler = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [busy]);

  const pickImages = useCallback(async (files: FileList | null) => {
    if (!files?.length) return;
    const room = 2 - images.length;
    const next: string[] = [];
    for (const file of Array.from(files).slice(0, room)) {
      if (!file.type.startsWith("image/")) continue;
      try { next.push(await compressImage(file)); } catch { /* skip */ }
    }
    if (next.length) setImages((prev) => [...prev, ...next].slice(0, 2));
  }, [images.length]);

  const appendLog = useCallback((line: string) => {
    setLogs((prev) => {
      if (!line || prev[prev.length - 1] === line) return prev;
      return [...prev, line].slice(-6);
    });
  }, []);

  async function submit() {
    if (busy) return;
    if (text.trim().length < 2 && images.length === 0) {
      setError(lang === "zh" ? "再多说一点" : "Say a little more");
      setPhase("failed");
      return;
    }
    setError(null);
    setElapsed(0);
    setLogs([STAGE_COPY[lang].auditing]);
    setPhase("submitting");
    setStage("auditing");

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, text, images, lang }),
      });
      if (!res.ok || !res.body) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(json.error ?? `HTTP ${res.status}`);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let finished = false;

      while (!finished) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const blocks = buffer.split("\n\n");
        buffer = blocks.pop() ?? "";
        for (const block of blocks) {
          const ev = /^event:\s*(.+)$/m.exec(block)?.[1];
          const dataRaw = /^data:\s*(.+)$/m.exec(block)?.[1];
          if (!ev || !dataRaw) continue;
          let data: Record<string, unknown> = {};
          try { data = JSON.parse(dataRaw) as Record<string, unknown>; } catch { continue; }
          if (ev === "stage") {
            const next = String(data.stage ?? "");
            setStage(next);
            if (next === "auditing") setPhase("auditing");
            else if (next === "generating") setPhase("generating");
            else if (next === "parsing") setPhase("parsing");
            else if (next === "captioning") setPhase("captioning");
          } else if (ev === "log") {
            appendLog(String(data.line ?? ""));
          } else if (ev === "done") {
            finished = true;
            router.push(path(lang, `/p/${String(data.id)}`));
            return;
          } else if (ev === "rejected") {
            finished = true;
            setError(String(data.reason ?? d.reject.title));
            setPhase("rejected");
            return;
          } else if (ev === "error") {
            finished = true;
            setError(String(data.message ?? d.fail.timeout));
            setPhase("failed");
            return;
          }
        }
      }
      if (!finished) { setError(d.fail.timeout); setPhase("failed"); }
    } catch (err) {
      setError((err as Error).message);
      setPhase("failed");
    }
  }

  const examples = EXAMPLES[lang][kind];
  const visibleLogs = logs.length ? logs.slice(-3) : [STAGE_COPY[lang][stage] ?? STAGE_COPY[lang].generating];

  return (
    <div className="relative">
      <div className="frame relative shadow-[0_24px_60px_rgba(0,0,0,0.22)] transition-colors hover:border-hairline-strong" aria-busy={busy}>
        <div className="frame-bar">
          <span className="h-[5px] w-[5px] rounded-full bg-action" />
          <span className="text-ink">
            {lang === "zh"
              ? kind === "kline"
                ? "人生 K 线工作台"
                : "傅里叶画室工作台"
              : kind === "kline"
                ? "Life K-Line Studio"
                : "Fourier Studio"}
          </span>
        </div>

        <div className={`p-3 transition-opacity sm:p-5 ${busy ? "opacity-35" : ""}`}>
          {kind === "fourier" && (
            <div className="mb-3 grid gap-2 sm:grid-cols-[auto_1fr] sm:items-center">
              <button
                type="button"
                onClick={() => setDrawOpen(true)}
                disabled={busy}
                className="btn group h-10 border-gold/40 px-3.5 text-[12.5px] text-gold hover:border-gold/70 hover:bg-gold/5"
              >
                <svg className="transition-transform duration-300 group-hover:-rotate-6" width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden>
                  <path d="M3 13l1-3 7-7 2 2-7 7-3 1Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
                  <path d="m9.5 4.5 2 2" stroke="currentColor" strokeWidth="1.3" />
                </svg>
                {d.draw.open}
              </button>
              <span className="text-[11px] leading-relaxed text-ink3">
                {lang === "zh" ? "不想写字？自己画一个轮廓，几秒出结果。" : "Don't feel like typing? Draw an outline — result in seconds."}
              </span>
            </div>
          )}

          <div className="relative">
            <span className="mono pointer-events-none absolute left-0 top-1.5 select-none text-[13px] text-action">
              &gt;
            </span>
            <textarea
              ref={textRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={busy}
              rows={kind === "kline" ? 5 : 4}
              maxLength={2400}
              placeholder={kind === "kline" ? d.kline.placeholder : d.home.placeholder}
              className="mono w-full resize-none border-0 bg-transparent py-1 pl-4 pr-1 text-[14px] leading-relaxed text-ink outline-none placeholder:text-ink3"
            />
          </div>

          {kind === "fourier" && images.length > 0 && (
            <div className="mt-2 flex gap-2">
              {images.map((src, i) => (
                <div key={i} className="relative h-16 w-16 overflow-hidden border border-hairline-strong">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                    className="absolute right-0 top-0 flex h-4 w-4 items-center justify-center bg-canvas/90 text-[10px] text-ink2 hover:text-ink"
                    aria-label={d.common.close}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="mt-3 flex flex-col gap-3 border-t border-hairline pt-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {kind === "fourier" ? (
                <>
                  <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => pickImages(e.target.files)} />
                  <button
                    type="button"
                    className="btn h-9 px-3 text-[12px]"
                    onClick={() => fileRef.current?.click()}
                    disabled={busy || images.length >= 2}
                  >
                    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden>
                      <path d="M9.5 4 5 8.5a2.5 2.5 0 0 0 3.5 3.5l4.5-4.5a4 4 0 0 0-5.5-5.5L3 6.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                    </svg>
                    {d.home.upload} [{images.length}/2]
                  </button>
                  <span className="mono text-[10px] uppercase tracking-[0.06em] text-ink3">PNG/JPG ≤ 5MB</span>
                </>
              ) : (
                <span className="mono text-[10.5px] uppercase tracking-[0.06em] text-ink3">
                  {lang === "zh" ? "也可以用一句话概括" : "A name or a short bio works too"}
                </span>
              )}
            </div>

            <div className="flex w-full flex-col gap-1.5 sm:w-auto sm:items-end">
              <button type="button" className="btn btn-primary btn-lg group w-full px-7 sm:w-auto" onClick={submit} disabled={busy}>
                {kind === "kline" ? d.home.submitKline : d.home.submit}
                <svg className="transition-transform duration-300 group-hover:translate-x-1" width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
                  <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <span className="mono text-[9.5px] uppercase tracking-[0.08em] text-ink3">{d.home.freeNote}</span>
            </div>
          </div>
        </div>

        {busy && (
          <div className="fade-in absolute inset-0 z-20 flex items-center justify-center bg-canvas/94 px-4 backdrop-blur-[1px]">
            <div className="w-full max-w-[560px]">
              <div className="mb-2 flex items-baseline justify-between gap-3">
                <p className="mono text-[12px] uppercase tracking-[0.1em] text-ink">{STAGE_COPY[lang][stage] ?? STAGE_COPY[lang].generating}</p>
                <p className="mono text-[11px] text-ink2">
                  {lang === "zh" ? "已用" : "ELAPSED"} <b className="text-action">{(elapsed / 1000).toFixed(1)}</b>s
                </p>
              </div>
              <div className="progress-track">
                <div className="progress-run" />
              </div>

              <div className="mt-3 border border-hairline bg-[#07080b] px-3 py-2.5" aria-live="polite">
                <div className="mb-1.5 flex items-center gap-2">
                  <span className="live-dot h-[5px] w-[5px] rounded-full bg-action" />
                  <span className="mono text-[9px] uppercase tracking-[0.12em] text-ink3">{d.home.logTitle}</span>
                </div>
                <div className="space-y-1">
                  {visibleLogs.map((line, i) => {
                    const latest = i === visibleLogs.length - 1;
                    return (
                      <p
                        key={line}
                        className={`log-line mono truncate text-[11px] leading-relaxed ${latest ? "text-action" : "text-ink3"}`}
                      >
                        <span className="mr-1.5 text-ink3">&gt;</span>
                        {line}
                        {latest && <span className="ml-1 inline-block animate-pulse text-action">▍</span>}
                      </p>
                    );
                  })}
                </div>
              </div>

              <p className="mono mt-2.5 text-center text-[10.5px] uppercase tracking-[0.1em] text-ink2">{d.home.logEta}</p>
            </div>
          </div>
        )}
      </div>

      {(phase === "rejected" || phase === "failed") && (
        <div
          className={`mt-3 flex flex-wrap items-center gap-3 border px-3 py-2.5 text-[12.5px] ${
            phase === "rejected" ? "border-danger/40 bg-danger/8 text-danger" : "border-hairline-strong bg-panel2 text-ink2"
          }`}
          role="alert"
        >
          <span className="mono text-[10.5px] uppercase tracking-[0.1em]">
            {phase === "rejected" ? "REJECTED" : "FAILED"}
          </span>
          <span className="text-ink2">{error}</span>
          <button
            type="button"
            className="btn ml-auto h-7 px-2.5 text-[11.5px]"
            onClick={() => { setPhase("idle"); setError(null); }}
          >
            {phase === "rejected" ? d.reject.retry : d.fail.retry}
          </button>
        </div>
      )}

      <div className="mt-5">
        <div className="sec-head">
          <span className="sec-title">{d.home.examplesTitle}</span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {examples.map((ex, i) => (
            <button
              key={ex.label}
              type="button"
              onClick={() => { setText(ex.text); setPhase("idle"); setError(null); textRef.current?.focus(); }}
              disabled={busy}
              className="group flex flex-col items-start gap-1.5 border border-hairline bg-panel p-2.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-action/35 hover:bg-panel2 disabled:opacity-50"
            >
              <div className="flex w-full items-center justify-between">
                <span className="mono text-[9.5px] uppercase tracking-[0.1em] text-ink3">
                  CH-{i + 1} · {ex.tag}
                </span>
                {ex.glyph ? (
                  <svg width="22" height="18" viewBox="0 0 40 34" fill="none" aria-hidden className="text-gold/80 transition-transform duration-300 group-hover:scale-110">
                    <path d={ex.glyph} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : (
                  <span className="mono text-[9px] text-action">K</span>
                )}
              </div>
              <span className="text-[13px] text-ink">{ex.label}</span>
              <span className="text-[11.5px] leading-snug text-ink3">{ex.hint}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-y border-hairline py-2">
        <span className="mono flex items-center gap-2 text-[10.5px] uppercase tracking-[0.08em] text-ink2">
          <span className={`h-[5px] w-[5px] rounded-full ${live.length ? "live-dot bg-action" : "bg-ink3"}`} />
          [LIVE] {live.length ? d.home.liveTitle(live.length) : d.home.liveIdle}
        </span>
        {live.slice(0, 3).map((item) => (
          <span key={item.id} className="mono flex items-center gap-1.5 text-[10.5px] text-ink3">
            <span className="max-w-[130px] truncate">{item.title}</span>
            <span className="text-action">{item.seconds}s</span>
          </span>
        ))}
      </div>

      {drawOpen && (
        <DrawPadModal
          lang={lang}
          onClose={() => setDrawOpen(false)}
          onSwitchText={() => {
            setDrawOpen(false);
            requestAnimationFrame(() => textRef.current?.focus());
          }}
          onDone={(id) => router.push(path(lang, `/p/${id}`))}
        />
      )}
    </div>
  );
}
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ORDERS, SAMPLE_COUNT, parseStrokes, transform, walkChains, normalizeStrokes, type FourierModel, type Stroke } from "@/lib/fourier";

const C_CYAN = "#94c4c0";
const C_GOLD = "#dfbc75";
const ROUND_MS = 4000;
const DRAW_MS = 3720;

const VB = { x0: -150, y0: -120, x1: 400, y1: 400 };
/** Both chains hang from a single root just outside the drawing's top-left corner. */
const CHAIN = { x: -80, y: -80 };

/** Fit to the ink that actually exists, not to a fixed virtual canvas. */
function modelBox(model: FourierModel | null) {
  if (!model) return VB;
  const level = model.levels[model.levels.length - 1];
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (let i = 0; i < level.x.length; i++) {
    const x = level.x[i];
    const y = level.y[i];
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  // The outer chain circle reaches roughly one fundamental radius beyond the root.
  const r1 = Math.max(model.terms[0]?.rx ?? 0, model.terms[0]?.ry ?? 0);
  x0 = Math.min(x0, CHAIN.x - r1 * 1.15);
  y0 = Math.min(y0, CHAIN.y - r1 * 1.15);
  const pad = 24;
  return { x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + pad };
}

export interface Caption { at: number; text: string }

interface Props {
  svg: string;
  captions?: Caption[];
  onLevels?: (levels: { order: number; error: number }[]) => void;
}

export default function FourierPlayer({ svg, captions = [], onLevels }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef(0);
  const lastRef = useRef<number | null>(null);

  const [stage, setStage] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [showRef, setShowRef] = useState(true);
  const [exporting, setExporting] = useState(false);

  const parsed = useMemo(() => {
    try {
      const strokes = parseStrokes(svg);
      if (!strokes.length) return null;
      const norm = normalizeStrokes(strokes);
      return { strokes: norm, model: transform(norm) };
    } catch {
      return null;
    }
  }, [svg]);

  const modelRef = useRef<FourierModel | null>(null);
  const strokesRef = useRef<Stroke[] | null>(null);
  useEffect(() => {
    modelRef.current = parsed?.model ?? null;
    strokesRef.current = parsed?.strokes ?? null;
    if (parsed) onLevels?.(parsed.model.levels.map((l) => ({ order: l.order, error: l.error })));
  }, [parsed, onLevels]);

  const viewRef = useRef({ scale: 1, dx: 0, dy: 0, dpr: 1 });

  const draw = useCallback((progressElapsed: number, stageIndex: number) => {
    const canvas = canvasRef.current;
    const model = modelRef.current;
    if (!canvas || !model) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { scale, dx, dy, dpr } = viewRef.current;
    const level = model.levels[Math.min(stageIndex, model.levels.length - 1)];
    if (!level) return;

    const progress = Math.min(1, progressElapsed / DRAW_MS);
    const end = Math.floor(progress * SAMPLE_COUNT);
    const tick = end % SAMPLE_COUNT;

    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * dx, dpr * dy);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (showRef && strokesRef.current) {
      ctx.strokeStyle = "rgba(255,255,255,0.13)";
      ctx.lineWidth = 1 / scale;
      ctx.setLineDash([3 / scale, 4 / scale]);
      ctx.beginPath();
      for (const stroke of strokesRef.current) {
        ctx.moveTo(stroke[0][0], stroke[0][1]);
        for (let i = 1; i < stroke.length; i++) ctx.lineTo(stroke[i][0], stroke[i][1]);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const upper = new Path2D();
    const side = new Path2D();
    const pen = walkChains(model, level.order, tick, CHAIN.x, CHAIN.y, (axis, x, y, r, nx, ny) => {
      const path = axis === 0 ? upper : side;
      if (r * scale > 0.55) {
        path.moveTo(x + r, y);
        path.arc(x, y, r, 0, Math.PI * 2);
        path.moveTo(x, y);
        path.lineTo(nx, ny);
      }
    });

    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1 / scale;
    ctx.strokeStyle = C_CYAN;
    ctx.stroke(upper);
    ctx.strokeStyle = C_GOLD;
    ctx.stroke(side);
    ctx.globalAlpha = 1;

    ctx.setLineDash([4 / scale, 5 / scale]);
    ctx.beginPath();
    ctx.moveTo(pen.x, pen.upperY);
    ctx.lineTo(pen.x, pen.y);
    ctx.strokeStyle = "rgba(148,196,192,0.75)";
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pen.leftX, pen.y);
    ctx.lineTo(pen.x, pen.y);
    ctx.strokeStyle = "rgba(223,188,117,0.75)";
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    for (let i = 0; i <= end; i++) {
      const j = i % SAMPLE_COUNT;
      const strokeId = model.samples[j][2];
      if (i && (level.order === 1 || (strokeId >= 0 && model.samples[i - 1][2] === strokeId))) {
        ctx.lineTo(level.x[j], level.y[j]);
      } else {
        ctx.moveTo(level.x[j], level.y[j]);
      }
    }
    ctx.strokeStyle = "#ff936b";
    ctx.lineWidth = Math.max(1.2, 1.9 * scale) / scale;
    ctx.shadowColor = "rgba(255,147,107,0.55)";
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.shadowBlur = 0;

    const dot = (x: number, y: number, r: number, color: string) => {
      ctx.beginPath();
      ctx.fillStyle = color;
      ctx.arc(x, y, r / scale, 0, Math.PI * 2);
      ctx.fill();
    };
    dot(pen.x, pen.upperY, 2.6, C_CYAN);
    dot(pen.leftX, pen.y, 2.6, C_GOLD);
    dot(pen.x, pen.y, 7, "rgba(255,147,107,0.18)");
    dot(pen.x, pen.y, 2.8, "#ffd8c4");
  }, [showRef]);

  const resize = useCallback(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const pad = w < 560 ? 8 : 20;
    const bb = modelBox(modelRef.current);
    const bw = bb.x1 - bb.x0 || 1;
    const bh = bb.y1 - bb.y0 || 1;
    const scale = Math.min((w - 2 * pad) / bw, (h - 2 * pad) / bh);
    const dx = (w - bw * scale) / 2 - bb.x0 * scale;
    const dy = (h - bh * scale) / 2 - bb.y0 * scale;
    viewRef.current = { scale, dx, dy, dpr };
    draw(elapsed, stage);
  }, [draw, elapsed, stage]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const ro = new ResizeObserver(() => resize());
    ro.observe(wrap);
    resize();
    return () => ro.disconnect();
  }, [resize]);

  useEffect(() => {
    if (!playing) return;
    let cancelled = false;
    const step = (now: number) => {
      if (cancelled) return;
      if (lastRef.current !== null) {
        const dt = now - lastRef.current;
        setElapsed((prev) => {
          const next = prev + dt;
          if (next >= ROUND_MS) {
            setStage((s) => {
              if (s >= ORDERS.length - 1) { setPlaying(false); return s; }
              return s + 1;
            });
            return 0;
          }
          return next;
        });
      }
      lastRef.current = now;
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => { cancelled = true; lastRef.current = null; cancelAnimationFrame(rafRef.current); };
  }, [playing]);

  useEffect(() => { if (!exporting) draw(elapsed, stage); }, [elapsed, stage, draw, exporting]);

  const currentCaption = useMemo(() => {
    if (!captions.length) return null;
    const total = ORDERS.length * ROUND_MS;
    const p = (stage * ROUND_MS + elapsed) / total;
    let active: Caption | null = null;
    for (const c of captions) if (c.at <= p) active = c;
    return active;
  }, [captions, stage, elapsed]);

  async function handleExport() {
    const canvas = canvasRef.current;
    if (!canvas || !modelRef.current) return;
    const types = ["video/mp4;codecs=avc1", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
    const mimeType = types.find((type) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(type));
    if (!mimeType) { alert("unsupported"); return; }
    setExporting(true);
    try {
      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6_000_000 });
      const chunks: Blob[] = [];
      const done = new Promise<Blob>((resolve) => {
        recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
      });
      recorder.start(1000);
      const stepMs = 1000 / 30;
      const totalFrames = Math.round((ORDERS.length * ROUND_MS) / stepMs);
      for (let f = 0; f < totalFrames; f++) {
        const t = f * stepMs;
        const s = Math.min(ORDERS.length - 1, Math.floor(t / ROUND_MS));
        draw(t - s * ROUND_MS, s);
        await new Promise((r) => setTimeout(r, stepMs));
      }
      recorder.stop();
      const blob = await done;
      stream.getTracks().forEach((track) => track.stop());
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `fourier-${Date.now()}.${mimeType.includes("mp4") ? "mp4" : "webm"}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } finally {
      setExporting(false);
      setElapsed(0);
      setStage(0);
    }
  }

  const level = parsed?.model.levels[stage];

  if (!parsed) {
    return (
      <div className="flex h-full items-center justify-center">
        <span className="mono text-[10.5px] uppercase tracking-[0.12em] text-ink3">PLAYER LOAD FAILED</span>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="relative min-h-0 flex-1 overflow-hidden bg-[#06070a]">
        <div ref={wrapRef} className="absolute inset-0">
          <canvas ref={canvasRef} className="block" aria-label="傅里叶绘制动画" />
        </div>

        <div className="mono pointer-events-none absolute left-2.5 top-2 text-[9px] uppercase leading-relaxed tracking-[0.08em] text-ink3">
          + GRID: 28PX
          <br />
          RANGE: {level ? level.order : "—"} HARMONICS
        </div>
        <div className="mono pointer-events-none absolute right-2.5 top-2 text-right text-[9px] uppercase leading-relaxed tracking-[0.08em] text-ink3">
          RES: 4096 PTS
          <br />
          <span className="text-action/80">SYNC LOCKED</span>
        </div>

        {exporting && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-canvas/88">
            <div className="h-[2px] w-40 overflow-hidden bg-white/10">
              <div className="h-full w-1/3 animate-pulse bg-action" />
            </div>
            <p className="mono text-[10.5px] uppercase tracking-[0.1em] text-ink">RENDERING IN YOUR BROWSER</p>
            <p className="mono text-[9.5px] uppercase tracking-[0.08em] text-ink3">KEEP THIS TAB FOREGROUND</p>
          </div>
        )}
      </div>

      {captions.length > 0 && (
        <div className="flex min-h-[34px] items-center justify-center border-t border-hairline px-4 py-1.5">
          <p className="text-center text-[12px] leading-snug text-ink2">
            {currentCaption ? `「${currentCaption.text}」` : "\u00a0"}
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 border-t border-hairline px-3 py-2">
        <button
          type="button"
          className="btn h-8 border-action/70 px-3 text-[12px] text-action"
          onClick={() => {
            if (elapsed >= ROUND_MS && stage >= ORDERS.length - 1) { setStage(0); setElapsed(0); }
            setPlaying((p) => !p);
          }}
        >
          <span aria-hidden>{playing ? "❚❚" : "▶"}</span>
          {playing ? "暂停" : "播放"}
        </button>
        <button
          type="button"
          className="btn h-8 px-2.5 text-[12px]"
          onClick={() => { setStage(0); setElapsed(0); setPlaying(true); }}
        >
          ↺ 重播
        </button>
        <label className="flex cursor-pointer items-center gap-1.5 text-[11.5px] text-ink2">
          <input type="checkbox" checked={showRef} onChange={(e) => setShowRef(e.target.checked)} className="accent-[#7CFF6B]" />
          显示底图
        </label>

        <div className="ml-auto flex items-center gap-1.5">
          <span className="mono text-[9.5px] uppercase tracking-[0.1em] text-ink3">ORDER N:</span>
          {ORDERS.map((n, i) => (
            <button
              key={n}
              type="button"
              onClick={() => { setPlaying(false); setStage(i); setElapsed(DRAW_MS); }}
              data-active={i === stage}
              className="chip"
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-hairline px-3 py-2">
        <span className="mono text-[10.5px] uppercase tracking-[0.06em] text-ink2">
          N = <b className="text-ink">{level?.order ?? "—"}</b>
        </span>
        <span className="mono text-[10.5px] uppercase tracking-[0.06em] text-ink3">
          误差 <b className="text-ink2">{level ? level.error.toFixed(2) : "—"}%</b>
        </span>
        <span className="mono text-[10.5px] uppercase tracking-[0.06em] text-ink3">
          {(elapsed / 1000).toFixed(1)}s / {(ROUND_MS / 1000).toFixed(1)}s
        </span>
        <div className="h-[3px] min-w-[80px] flex-1 overflow-hidden bg-white/8">
          <div className="h-full bg-action transition-[width] duration-100" style={{ width: `${(elapsed / ROUND_MS) * 100}%` }} />
        </div>
        <button type="button" className="mono text-[10px] uppercase tracking-[0.1em] text-ink2 hover:text-action" onClick={handleExport} disabled={exporting}>
          ↓ 导出视频
        </button>
      </div>
    </div>
  );
}

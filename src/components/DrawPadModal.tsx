"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { t, type Lang } from "@/lib/site";

const W = 1000;
const H = 560;
const BRUSHES = [3, 6, 10];

interface Stroke {
  points: number[][];
  width: number;
}

export default function DrawPadModal({
  lang,
  onClose,
  onSwitchText,
  onDone,
}: {
  lang: Lang;
  onClose: () => void;
  onSwitchText: () => void;
  onDone: (id: string) => void;
}) {
  const d = t(lang);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const drawingRef = useRef(false);
  const [brush, setBrush] = useState(6);
  const [stats, setStats] = useState({ strokes: 0, points: 0 });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform((dpr * rect.width) / W, 0, 0, (dpr * rect.height) / H, 0, 0);
    ctx.clearRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(255,255,255,0.055)";
    ctx.lineWidth = 0.8;
    for (let x = 0; x <= W; x += 50) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 50) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(255,255,255,0.1)";
    ctx.beginPath();
    ctx.moveTo(W / 2, 0);
    ctx.lineTo(W / 2, H);
    ctx.moveTo(0, H / 2);
    ctx.lineTo(W, H / 2);
    ctx.stroke();

    ctx.strokeStyle = "#DFBC75";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const stroke of strokesRef.current) {
      if (stroke.points.length < 2) continue;
      ctx.lineWidth = stroke.width;
      ctx.beginPath();
      ctx.moveTo(stroke.points[0][0], stroke.points[0][1]);
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i][0], stroke.points[i][1]);
      }
      ctx.stroke();
    }

    const last = strokesRef.current[strokesRef.current.length - 1];
    const tip = last?.points[last.points.length - 1];
    if (tip) {
      ctx.save();
      ctx.shadowColor = "#7CFF6B";
      ctx.shadowBlur = 14;
      ctx.fillStyle = "#7CFF6B";
      ctx.beginPath();
      ctx.arc(tip[0], tip[1], 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }, []);

  const syncStats = useCallback(() => {
    let points = 0;
    for (const stroke of strokesRef.current) points += stroke.points.length;
    setStats({ strokes: strokesRef.current.length, points });
  }, []);

  useEffect(() => {
    redraw();
    const onResize = () => redraw();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [redraw]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, saving]);

  const toPoint = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = event.currentTarget;
    const rect = canvas.getBoundingClientRect();
    return [
      ((event.clientX - rect.left) / rect.width) * W,
      ((event.clientY - rect.top) / rect.height) * H,
    ];
  };

  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!event.isPrimary || event.button > 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drawingRef.current = true;
    strokesRef.current.push({ points: [toPoint(event)], width: brush });
    syncStats();
    redraw();
  };

  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !event.isPrimary) return;
    const stroke = strokesRef.current[strokesRef.current.length - 1];
    if (!stroke) return;
    const point = toPoint(event);
    const last = stroke.points[stroke.points.length - 1];
    if (last && Math.hypot(point[0] - last[0], point[1] - last[1]) < 2.2) return;
    stroke.points.push(point);
    syncStats();
    redraw();
  };

  const onPointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      /* pointer already released */
    }
    const stroke = strokesRef.current[strokesRef.current.length - 1];
    if (stroke && stroke.points.length < 2) strokesRef.current.pop();
    syncStats();
    redraw();
  };

  const undo = () => {
    if (saving) return;
    strokesRef.current.pop();
    syncStats();
    redraw();
  };

  const clear = () => {
    if (saving) return;
    strokesRef.current = [];
    setError(null);
    syncStats();
    redraw();
  };

  async function generate() {
    if (saving) return;
    if (stats.points < 12 || stats.strokes === 0) {
      setError(d.draw.tooSmall);
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/draw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang, strokes: strokesRef.current.map((stroke) => stroke.points) }),
      });
      const json = (await res.json()) as { id?: string; error?: string };
      if (!res.ok || !json.id) throw new Error(json.error ?? `HTTP ${res.status}`);
      onDone(json.id);
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  return (
    <div
      className="fade-in fixed inset-0 z-50 flex items-start justify-center bg-black/70 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={d.draw.title}
        className="modal-in frame flex h-[100dvh] max-h-[100dvh] w-full max-w-[900px] flex-col overflow-y-auto bg-panel shadow-[0_24px_80px_rgba(0,0,0,0.55)] sm:h-auto sm:max-h-[94vh]"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-hairline bg-panel p-4 sm:p-5">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <span className="live-dot h-[6px] w-[6px] rounded-full bg-action" />
              <h2 className="font-display text-[20px] font-bold tracking-[-0.02em] text-ink sm:text-[24px]">{d.draw.title}</h2>
            </div>
            <p className="text-[12px] text-ink2">{d.draw.sub}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="btn btn-sq shrink-0 text-[16px] text-ink2"
            aria-label={d.draw.close}
          >
            ×
          </button>
        </div>

        <div className="grid gap-2 border-b border-hairline p-4 sm:grid-cols-2 sm:p-5">
          <div className="flex items-start gap-3 border border-action/60 bg-action/[0.04] p-3 transition-colors">
            <span className="mono mt-[1px] text-[10px] text-action">01</span>
            <div>
              <p className="text-[13.5px] font-semibold text-ink">{d.draw.tabDraw}</p>
              <p className="mt-0.5 text-[11.5px] text-ink2">{d.draw.tabDrawHint}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSwitchText}
            className="flex items-start gap-3 border border-hairline p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-action/30 hover:bg-panel2"
          >
            <span className="mono mt-[1px] text-[10px] text-ink3">02</span>
            <div>
              <p className="text-[13.5px] font-semibold text-ink">{d.draw.tabText}</p>
              <p className="mt-0.5 text-[11.5px] text-ink2">{d.draw.tabTextHint}</p>
            </div>
          </button>
        </div>

        <div className="p-4 sm:p-5">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="mono text-[10px] uppercase tracking-[0.1em] text-ink3">{d.draw.brush}</span>
              {BRUSHES.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setBrush(size)}
                  disabled={saving}
                  aria-label={`${d.draw.brush} ${size}`}
                  aria-pressed={brush === size}
                  className={`grid h-8 w-8 place-items-center border transition-all duration-200 hover:-translate-y-0.5 ${
                    brush === size ? "border-action bg-action/10" : "border-hairline hover:border-hairline-strong"
                  }`}
                >
                  <span
                    className="rounded-full bg-ink"
                    style={{ width: `${Math.max(4, size)}px`, height: `${Math.max(4, size)}px` }}
                  />
                </button>
              ))}
              <span className="mx-1 h-4 w-px bg-hairline" />
              <button type="button" onClick={undo} disabled={saving || stats.strokes === 0} className="btn h-8 px-2.5 text-[11.5px]">
                {d.draw.undo}
              </button>
              <button type="button" onClick={clear} disabled={saving || stats.strokes === 0} className="btn h-8 px-2.5 text-[11.5px]">
                {d.draw.clear}
              </button>
            </div>
            <span className="mono text-[10px] uppercase tracking-[0.08em] text-ink3">
              {d.draw.strokes(stats.strokes)} · {d.draw.points(stats.points)}
            </span>
          </div>

          <div className="relative overflow-hidden border border-hairline-strong bg-[#07080b] transition-colors hover:border-action/35">
            <canvas
              ref={canvasRef}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              className="block aspect-[25/14] w-full cursor-crosshair touch-none"
            />
            {stats.strokes === 0 && (
              <span className="mono pointer-events-none absolute inset-0 grid place-items-center text-[11px] uppercase tracking-[0.12em] text-ink3/70">
                {lang === "zh" ? "按住拖动，画一个轮廓" : "Press and drag to draw an outline"}
              </span>
            )}
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-1">
            <span className="mono text-[10px] uppercase tracking-[0.08em] text-ink3">{d.draw.hint}</span>
            <span className="mono text-[10px] uppercase tracking-[0.08em] text-ink3">{d.draw.localNote}</span>
          </div>

          {error && (
            <p className="mt-3 border border-danger/40 bg-danger/8 px-3 py-2 text-[12px] text-danger" role="alert">
              {error}
            </p>
          )}
        </div>

        <div className="mt-auto flex flex-col gap-2.5 border-t border-hairline p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <span className="mono text-[10px] uppercase tracking-[0.08em] text-ink3">
            {lang === "zh" ? "生成后自动打开播放器" : "The player opens automatically"}
          </span>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} disabled={saving} className="btn btn-lg px-4">
              {d.common.cancel}
            </button>
            <button
              type="button"
              onClick={generate}
              disabled={saving || stats.strokes === 0}
              className="btn btn-primary btn-lg group px-6"
            >
              {saving ? d.draw.saving : d.draw.generate}
              {!saving && (
                <svg className="transition-transform duration-300 group-hover:translate-x-1" width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
                  <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
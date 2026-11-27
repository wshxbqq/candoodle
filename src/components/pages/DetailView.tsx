import Link from "next/link";
import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import StatusStrip, { Dot } from "@/components/StatusStrip";
import FourierPlayer from "@/components/FourierPlayer";
import KLinePlayer from "@/components/KLinePlayer";
import MiniCandles from "@/components/MiniCandles";
import CopyLink from "@/components/CopyLink";
import { getWork } from "@/lib/works";
import { path, studioPath, t, type Lang } from "@/lib/site";

interface KlineEvent { year: number; phase: string; label: string; title: string; detail: string; close: number }
interface KlineConfig { person: string; scope: string; phases: { name: string; glyph: string; role: string }[]; events: KlineEvent[] }

export default async function DetailView({ lang, id }: { lang: Lang; id: string }) {
  const d = t(lang);
  const work = await getWork(id).catch(() => null);
  if (!work) notFound();

  if (work.status !== "ready") {
    return (
      <>
        <SiteHeader lang={lang} />
        <main className="relative z-10 mx-auto max-w-[720px] px-4 py-24 text-center">
          <p className="mono mb-3 text-[10px] uppercase tracking-[0.16em] text-ink3">{work.status}</p>
          <h1 className="font-display text-[24px] font-bold text-ink">
            {work.status === "generating" ? d.generating.title : work.status === "rejected" ? d.reject.title : d.fail.title}
          </h1>
          {work.error && <p className="mono mt-3 text-[11.5px] text-ink3">{work.error}</p>}
          <div className="mt-6 flex justify-center gap-2">
            <Link href={studioPath(lang, work.kind)} className="btn btn-primary">{d.detail.make}</Link>
            <Link href={path(lang, "/gallery")} className="btn">{d.detail.back}</Link>
          </div>
        </main>
        <SiteFooter lang={lang} />
      </>
    );
  }

  const isFourier = work.kind === "fourier";
  const captions = (work.meta?.captions as { at: number; text: string }[] | undefined) ?? [];
  let kline: KlineConfig | null = null;
  if (!isFourier && work.artifact) {
    try { kline = JSON.parse(work.artifact) as KlineConfig; } catch { kline = null; }
  }

  const date = new Date(work.created_at).toISOString().slice(0, 10);
  const shortId = work.id.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 10);

  return (
    <>
      <SiteHeader lang={lang} active={isFourier ? "fourier" : "kline"} />
      <StatusStrip
        left={
          <>
            <Dot />
            <em>{isFourier ? "FOURIER RECONSTRUCTION RUNNER" : "K-LINE COMPILER"}</em>
            <span className="sep">{"//"}</span>
            <span>{isFourier ? "EPICYCLE PLAYBACK" : "CANDLE REPLAY"}</span>
            <span className="sep">{"//"}</span>
            <span className="hidden sm:inline">{isFourier ? "DFT ENGINE: 1→192 HARMONICS" : "BEAT GRID: 112.5 BPM"}</span>
          </>
        }
        right={
          <>
            <span>ID: {shortId}</span>
            <span className="sep">|</span>
            <span className="on">ONLINE</span>
          </>
        }
      />

      <main className="relative z-10 mx-auto max-w-[1240px] px-3 pb-10 pt-6 sm:px-5">
        <div className="mono mb-3 flex flex-wrap items-center gap-2 text-[9.5px] uppercase tracking-[0.1em] text-ink3">
          <span className="text-action">● [RUNNER ONLINE]</span>
          <span className="sep">/</span>
          <span>STREAM: {isFourier ? "CH_01 // EPICYCLE_DECOMPOSITION" : "CH_02 // BIO_CANDLE"}</span>
          <span className="sep">/</span>
          <span className="hidden sm:inline">{isFourier ? "HARMONIC MATRIX LOCK: RADIX-2 FFT" : "MATRIX: BEAT-112.5"}</span>
        </div>

        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="mono mb-1.5 flex flex-wrap items-center gap-2 text-[9.5px] uppercase tracking-[0.1em]">
              <span className="border border-hairline px-1.5 py-[2px] text-ink2">{isFourier ? "FOURIER" : "K-LINE"}</span>
              <span className="text-ink3">{date}</span>
              <span className="border border-hairline px-1.5 py-[2px] text-ink3">ID: {shortId}</span>
            </div>
            <h1 className="font-display text-[28px] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[38px]">
              {work.title}
            </h1>
            {work.summary && <p className="mt-1 text-[12.5px] text-ink2">{work.summary}</p>}
          </div>
          <div className="flex items-center gap-2">
            <CopyLink label={d.detail.copy} copied={d.detail.copied} />
            <Link href={studioPath(lang, isFourier ? "fourier" : "kline")} className="btn btn-primary">
              <span aria-hidden>✎</span>
              {d.detail.make}
            </Link>
          </div>
        </div>

        {/* player frame */}
        <div className="frame">
          <div className="frame-bar">
            <span className="h-[5px] w-[5px] rounded-full bg-action" />
            <span className="text-ink">OSCILLOSCOPE_CH{isFourier ? "01" : "02"}</span>
            <span className="sep">{"//"}</span>
            <span>{isFourier ? "MODE: HARMONIC_TRACE" : "MODE: CANDLE_TRACE"}</span>
            <span className="ml-auto hidden sm:inline">
              {isFourier
                ? `STROKES ${String(work.meta?.strokes ?? "—")} | PTS ${String(work.meta?.points ?? "—")}`
                : `EVENTS ${String(work.meta?.events ?? "—")} | ${String(work.meta?.from ?? "—")}—${String(work.meta?.to ?? "—")}`}
            </span>
          </div>
          <div className="h-[min(74vh,660px)]">
            {isFourier ? (
              <FourierPlayer svg={work.artifact ?? ""} captions={captions} />
            ) : (
              <KLinePlayer workId={work.id} title={work.title} />
            )}
          </div>
        </div>

        <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_400px]">
          <div className="frame">
            <div className="frame-bar">
              <span className="text-ink2">● {isFourier ? "CAPTIONS" : "EVENT LEDGER"}</span>
              <span className="sep">{"//"}</span>
              <span>{isFourier ? "谐波解析时序" : "生平节点"}</span>
              <span className="ml-auto">
                {isFourier ? `${captions.length} LINES` : `${kline?.events.length ?? 0} EVENTS`}
              </span>
            </div>
            <div className="p-2">
              {isFourier ? (
                captions.length === 0 ? (
                  <p className="mono px-2 py-3 text-[10.5px] uppercase tracking-[0.1em] text-ink3">NO CAPTIONS</p>
                ) : (
                  captions.map((c, i) => (
                    <div key={i} className="rowline">
                      <span className="mono w-12 shrink-0 text-[10.5px] text-action">
                        {String(Math.round(c.at * 100)).padStart(2, "0")}%
                      </span>
                      <span className="text-[12px] text-ink2">{c.text}</span>
                    </div>
                  ))
                )
              ) : (
                (kline?.events ?? []).map((e, i) => {
                  const prev = i === 0 ? e.close : (kline?.events[i - 1].close ?? e.close);
                  const up = e.close >= prev;
                  return (
                    <div key={`${e.year}-${i}`} className="rowline items-start">
                      <span className="mono w-11 shrink-0 pt-[1px] text-[10.5px] text-ink3">{e.year}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[12px] text-ink">{e.title}</span>
                        <span className="block text-[11px] leading-snug text-ink3">{e.detail}</span>
                      </span>
                      <span className="mono shrink-0 text-[11px]" style={{ color: up ? "#FF4D4F" : "#2EE6A8" }}>
                        {e.close}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="space-y-3">
            {kline && (
              <div className="frame">
                <div className="frame-bar">
                  <span className="text-ink2">● OVERVIEW</span>
                  <span className="ml-auto">PEAK {Math.max(...kline.events.map((e) => e.close))} / TROUGH {Math.min(...kline.events.map((e) => e.close))}</span>
                </div>
                <div className="p-2">
                  <div className="h-24 border border-hairline bg-[#06070a]">
                    <MiniCandles events={kline.events.map((e) => ({ close: e.close }))} className="h-full w-full" width={320} height={200} />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {kline.phases.map((p) => (
                      <span key={p.name} className="mono border border-hairline px-1.5 py-[2px] text-[10px] text-ink2">
                        {p.glyph} {p.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="frame">
              <div className="frame-bar">
                <span className="text-ink2">● NOTICE</span>
                <span className="sep">{"//"}</span>
                <span>{isFourier ? "算法说明" : "声明"}</span>
              </div>
              <div className="p-3">
                <p className="mono mb-1.5 text-[9.5px] uppercase tracking-[0.12em] text-ink3">
                  {isFourier ? "DISCRETE FOURIER TRANSFORM" : "SCORE BASIS"}
                </p>
                <p className="text-[11.5px] leading-relaxed text-ink2">
                  {isFourier ? d.detail.fourierDisclaimer : d.detail.disclaimer}
                </p>
                <div className="mt-2.5 border border-hairline bg-panel2 p-2.5">
                  <p className="mono mb-1 text-[9px] uppercase tracking-[0.1em] text-ink3">
                    {isFourier ? "SIGNAL PATH" : "SCORING"}
                  </p>
                  <p className="text-[11px] leading-relaxed text-ink3">
                    {isFourier
                      ? "SVG 折线 → 4096 点等距重采样 → 最近邻笔顺重排 → 1–192 阶离散傅里叶 → 双链圆周投影重建。"
                      : "初始 100 为绘图基线，此后每根柱子以前一节点收值为开值。数值是创意演绎，不是事实评价。"}
                  </p>
                </div>
                {!isFourier && (
                  <div className="mono mt-2.5 grid grid-cols-2 gap-1.5 text-[10px] uppercase tracking-[0.06em] text-ink3">
                    <span>EVENTS <b className="text-ink2">{kline?.events.length ?? "—"}</b></span>
                    <span>SPAN <b className="text-ink2">{String(work.meta?.from ?? "—")}–{String(work.meta?.to ?? "—")}</b></span>
                  </div>
                )}
                {isFourier && (
                  <div className="mono mt-2.5 grid grid-cols-2 gap-1.5 text-[10px] uppercase tracking-[0.06em] text-ink3">
                    <span>STROKES <b className="text-ink2">{String(work.meta?.strokes ?? "—")}</b></span>
                    <span>POINTS <b className="text-ink2">{String(work.meta?.points ?? "—")}</b></span>
                  </div>
                )}
                {work.input_text && (
                  <>
                    <p className="mono mb-1 mt-2.5 text-[9px] uppercase tracking-[0.1em] text-ink3">INPUT</p>
                    <p className="line-clamp-4 text-[11px] leading-relaxed text-ink3">{work.input_text}</p>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}

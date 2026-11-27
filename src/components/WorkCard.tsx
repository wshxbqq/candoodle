import Link from "next/link";
import KLinePoster, { type PosterConfig } from "./KLinePoster";
import MiniCandles from "./MiniCandles";
import { path, t, type Kind, type Lang } from "@/lib/site";

export interface CardWork {
  id: string;
  kind: Kind;
  title: string;
  summary: string | null;
  artifact?: string | null;
  meta: Record<string, unknown> | null;
  created_at: string;
  is_seed?: boolean;
}

function ago(iso: string, lang: Lang) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return lang === "zh" ? "刚刚" : "just now";
  if (m < 60) return lang === "zh" ? `${m} 分钟前` : `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return lang === "zh" ? `${h} 小时前` : `${h}h ago`;
  const day = Math.floor(h / 24);
  if (day < 30) return lang === "zh" ? `${day} 天前` : `${day}d ago`;
  return new Date(iso).toISOString().slice(0, 10);
}

export default function WorkCard({ work, lang, index }: { work: CardWork; lang: Lang; index?: number }) {
  const d = t(lang);
  const series = (work.meta?.series as number[] | undefined) ?? [];
  const events = series.map((close) => ({ close }));
  const code = `${work.kind === "fourier" ? "DFT" : "KLINE"}.${String((index ?? 0) + 1).padStart(3, "0")}`;

  let poster: PosterConfig | null = null;
  if (work.kind === "kline" && work.artifact) {
    try {
      poster = JSON.parse(work.artifact) as PosterConfig;
    } catch {
      poster = null;
    }
  }

  const stats =
    work.kind === "kline"
      ? `${String(work.meta?.events ?? "—")} ${lang === "zh" ? "根K线" : "candles"}`
      : `${String(work.meta?.strokes ?? "—")} ${lang === "zh" ? "条折线" : "strokes"}`;

  return (
    <Link
      href={path(lang, `/p/${work.id}`)}
      data-kind={work.kind}
      style={{ animationDelay: `${Math.min(index ?? 0, 10) * 45}ms` }}
      className="group work-card card-hover reveal relative isolate flex flex-col overflow-hidden border border-hairline bg-panel"
    >
      <div className="relative aspect-[2/3] overflow-hidden border-b border-hairline bg-[#07080b]">
        <div className="media-zoom h-full w-full">
          {work.kind === "fourier" ? (
            <img
              src={`/api/works/${work.id}/raw`}
              alt={work.title}
              loading="lazy"
              className="h-full w-full object-contain p-6 opacity-90 transition-opacity group-hover:opacity-100"
            />
          ) : poster ? (
            <KLinePoster config={poster} className="h-full w-full" />
          ) : (
            <MiniCandles events={events} className="h-full w-full" width={320} height={480} />
          )}
        </div>
        <span className="mono pointer-events-none absolute bottom-2 right-2 border border-hairline bg-canvas/85 px-1.5 py-[2px] text-[9px] uppercase tracking-[0.1em] text-action opacity-0 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:opacity-100">
          {lang === "zh" ? "播放 →" : "PLAY →"}
        </span>
        <span className="mono absolute left-2 top-2 border border-hairline bg-canvas/80 px-1.5 py-[1px] text-[9px] uppercase tracking-[0.1em] text-ink2">
          {code}
        </span>
        {work.is_seed && (
          <span className="mono absolute right-2 top-2 border border-gold/30 bg-canvas/80 px-1.5 py-[1px] text-[9px] uppercase tracking-[0.1em] text-gold/80">
            {lang === "zh" ? "馆藏" : "ARCHIVE"}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 px-3 py-2.5">
        <h3 className="truncate text-[15px] font-semibold text-ink">{work.title}</h3>
        <p className="line-clamp-2 text-[12px] leading-snug text-ink2">{work.summary || d.home.disclaimer}</p>
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="mono text-[10.5px] uppercase tracking-[0.06em] text-ink3">{ago(work.created_at, lang)}</span>
          <span className="mono text-[10.5px] uppercase tracking-[0.06em] text-ink3">{stats}</span>
        </div>
      </div>
    </Link>
  );
}
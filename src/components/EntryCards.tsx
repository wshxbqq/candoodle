import Link from "next/link";
import KLinePoster, { type PosterConfig } from "./KLinePoster";
import CardGlow from "./CardGlow";
import { path, studioPath, t, type Lang } from "@/lib/site";
import type { CardWork } from "./WorkCard";

function posterOf(work: CardWork | undefined): PosterConfig | null {
  if (!work || work.kind !== "kline" || !work.artifact) return null;
  try {
    return JSON.parse(work.artifact) as PosterConfig;
  } catch {
    return null;
  }
}

function CandleFallback({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 140" className={className} aria-hidden>
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
        const up = [0, 1, 4, 6, 8].includes(i);
        const y = 20 + Math.abs(4 - i) * 8;
        const h = 14 + ((i * 7) % 22);
        const color = up ? "#FF4D4F" : "#2EE6A8";
        return (
          <g key={i}>
            <line x1={22 + i * 26} x2={22 + i * 26} y1={y - 8} y2={y + h + 8} stroke={color} strokeWidth="1" opacity="0.5" />
            <rect x={17 + i * 26} y={y} width="10" height={h} fill={up ? "none" : color} stroke={color} />
          </g>
        );
      })}
      <path d="M18 110 Q 60 100 88 80 T 150 52 T 240 28" fill="none" stroke="#DFBC75" strokeWidth="1.4" />
    </svg>
  );
}

function EpicycleFallback({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 140" className={className} aria-hidden>
      <circle cx="78" cy="72" r="34" fill="none" stroke="rgba(148,196,192,0.3)" strokeWidth="1" />
      <circle cx="102" cy="58" r="17" fill="none" stroke="rgba(223,188,117,0.4)" strokeWidth="1" />
      <line x1="78" y1="72" x2="102" y2="58" stroke="#94C4C0" strokeWidth="1" />
      <line x1="102" y1="58" x2="110" y2="46" stroke="#DFBC75" strokeWidth="1" />
      <path
        d="M110 46 C 138 38, 172 44, 190 62 C 208 80, 202 102, 178 106 C 154 110, 128 102, 106 98 C 86 95, 66 92, 58 78 C 50 63, 66 50, 84 54 C 96 57, 104 51, 110 46 Z"
        fill="none"
        stroke="#DFBC75"
        strokeWidth="1.6"
      />
      <circle cx="110" cy="46" r="3" fill="#7CFF6B" />
    </svg>
  );
}

export default function EntryCards({
  lang,
  active,
  works,
}: {
  lang: Lang;
  active: "kline" | "fourier" | "gallery";
  works: CardWork[];
}) {
  const d = t(lang);
  const klineWork = works.find((w) => w.kind === "kline");
  const fourierWork = works.find((w) => w.kind === "fourier");
  const klinePoster = posterOf(klineWork);
  const mosaic = works.slice(0, 3);

  const cards = [
    {
      key: "kline" as const,
      index: "01",
      title: d.home.entryKline,
      desc: d.home.entryKlineDesc,
      href: studioPath(lang, "kline"),
      preview: klinePoster ? (
        <KLinePoster config={klinePoster} variant="mini" className="h-full w-full" />
      ) : (
        <CandleFallback className="h-full w-full" />
      ),
    },
    {
      key: "fourier" as const,
      index: "02",
      title: d.home.entryFourier,
      desc: d.home.entryFourierDesc,
      href: studioPath(lang, "fourier"),
      preview: fourierWork ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/api/works/${fourierWork.id}/raw`}
          alt=""
          className="h-full w-full object-contain p-5 opacity-90"
        />
      ) : (
        <EpicycleFallback className="h-full w-full" />
      ),
    },
    {
      key: "gallery" as const,
      index: "03",
      title: d.home.entryGallery,
      desc: d.home.entryGalleryDesc,
      href: path(lang, "/gallery"),
      preview: (
        <div className="grid h-full grid-cols-3 gap-1.5">
          {[0, 1, 2].map((i) => {
            const work = mosaic[i];
            const poster = posterOf(work);
            return (
              <div key={i} className="min-h-0 overflow-hidden border border-hairline bg-[#07080b]">
                {work ? (
                  poster ? (
                    <KLinePoster config={poster} variant="mini" fit="slice" className="h-full w-full" />
                  ) : work.kind === "fourier" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/api/works/${work.id}/raw`} alt="" className="h-full w-full object-contain p-2" />
                  ) : (
                    <div className="h-full w-full bg-panel2" />
                  )
                ) : (
                  <div className="h-full w-full bg-panel2" />
                )}
              </div>
            );
          })}
        </div>
      ),
    },
  ];

  return (
    <section aria-label={lang === "zh" ? "三个入口" : "Three entrances"} className="grid gap-4 lg:grid-cols-3">
      {cards.map((card, index) => {
        const current = active === card.key;
        return (
          <Link
            key={card.key}
            href={card.href}
            aria-current={current ? "page" : undefined}
            style={{ animationDelay: `${100 + index * 80}ms` }}
            className={`group card-hover sheen reveal relative isolate flex min-h-[300px] flex-col border p-5 ${
              current
                ? "border-action/70 bg-[linear-gradient(180deg,#131c16_0%,#0c0d10_100%)] shadow-[0_18px_44px_rgba(0,0,0,0.28),inset_0_0_28px_rgba(124,255,107,0.05)]"
                : "border-hairline bg-[linear-gradient(180deg,#121317_0%,#0b0c0f_100%)] hover:border-action/30"
            }`}
          >
            <CardGlow tone={card.key === "fourier" ? "gold" : "green"} />
            <div className="mb-3 flex items-start justify-between gap-3">
              <div className="flex items-baseline gap-3">
                <span
                  className={`mono text-[34px] font-bold leading-none tracking-[-0.04em] transition-colors duration-300 group-hover:text-action/60 ${
                    current ? "text-action/35" : "text-ink3/45"
                  }`}
                >
                  {card.index}
                </span>
                <h2 className="font-display text-[24px] font-bold leading-none tracking-[-0.02em] text-ink sm:text-[26px]">
                  {card.title}
                </h2>
              </div>
              {current ? (
                <span className="mono flex shrink-0 items-center gap-1.5 border border-action/30 bg-action/10 px-2 py-[3px] text-[9.5px] uppercase tracking-[0.12em] text-action">
                  <span className="live-dot h-[5px] w-[5px] rounded-full bg-action" />
                  {d.home.entryCurrent}
                </span>
              ) : (
                <span className="mono shrink-0 border border-hairline px-2 py-[3px] text-[9.5px] uppercase tracking-[0.12em] text-ink3">
                  {d.home.entryGo}
                </span>
              )}
            </div>
            <p className="mb-4 max-w-[36ch] text-[13.5px] leading-[1.65] text-ink2">{card.desc}</p>
            <div className="relative mt-auto h-[142px] overflow-hidden border border-hairline bg-[#07080b]">
              <div className="grid-drift absolute inset-0 opacity-[0.55] [background-image:linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:24px_24px]" />
              <div className="media-zoom relative h-full w-full">{card.preview}</div>
            </div>
            <div className="mt-3 flex items-center border-t border-hairline pt-3">
              <span className={`mono text-[11.5px] transition-transform duration-300 group-hover:translate-x-0.5 ${current ? "text-action" : "text-ink2 group-hover:text-ink"}`}>
                {current
                  ? lang === "zh"
                    ? "在下方开始"
                    : "Start below"
                  : lang === "zh"
                    ? "进入 →"
                    : "Enter →"}
              </span>
            </div>
          </Link>
        );
      })}
    </section>
  );
}
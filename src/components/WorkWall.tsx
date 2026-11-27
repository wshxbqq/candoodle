import Link from "next/link";
import WorkCard, { type CardWork } from "./WorkCard";
import { path, t, type Kind, type Lang } from "@/lib/site";

interface Props {
  works: CardWork[];
  lang: Lang;
  kind?: Kind | "all";
  title?: string;
  kicker?: string;
  showFilters?: boolean;
  moreHref?: string;
}

export default function WorkWall({
  works,
  lang,
  kind = "all",
  title,
  kicker = "SIGNAL RECONSTRUCTION GALLERY",
  showFilters = true,
  moreHref,
}: Props) {
  const d = t(lang);
  const filters: { key: Kind | "all"; label: string }[] = [
    { key: "all", label: d.home.wallAll },
    { key: "fourier", label: d.nav.fourier },
    { key: "kline", label: d.nav.kline },
  ];

  return (
    <section>
      <div className="mb-1 flex items-center gap-2">
        <span className="mono text-[10px] uppercase tracking-[0.16em] text-ink3">{kicker}</span>
        <span className="h-px flex-1 bg-hairline" />
        <span className="mono text-[10px] uppercase tracking-[0.16em] text-ink3">
          {String(works.length).padStart(2, "0")} {lang === "zh" ? "件作品" : "WORKS"}
        </span>
      </div>

      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <h2 className="font-display text-[24px] font-bold tracking-[-0.01em] text-ink sm:text-[30px]">
          {title ?? d.home.wallTitle}
        </h2>
        <div className="flex items-center gap-3">
          {showFilters && (
            <div className="flex items-center gap-1.5">
              {filters.map((f) => (
                <Link
                  key={f.key}
                  href={f.key === "all" ? path(lang, "/gallery") : `${path(lang, "/gallery")}?kind=${f.key}`}
                  data-active={kind === f.key}
                  className={`border px-2.5 py-1 text-[11.5px] transition-all duration-200 hover:-translate-y-0.5 hover:border-action/30 hover:text-ink ${
                    kind === f.key
                      ? "border-hairline-strong bg-panel2 text-ink"
                      : "border-transparent text-ink2"
                  }`}
                >
                  {f.label}
                </Link>
              ))}
            </div>
          )}
          {moreHref && (
            <Link href={moreHref} className="group mono flex items-center gap-1 text-[10px] uppercase tracking-[0.1em] text-ink3 transition-colors hover:text-ink">
              {d.home.wallMore}
              <span className="transition-transform duration-300 group-hover:translate-x-0.5">→</span>
            </Link>
          )}
        </div>
      </div>

      {works.length === 0 ? (
        <div className="border border-dashed border-hairline py-14 text-center">
          <p className="mono text-[10.5px] uppercase tracking-[0.12em] text-ink3">{d.common.empty}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {works.map((work, i) => (
            <WorkCard key={work.id} work={work} lang={lang} index={i} />
          ))}
        </div>
      )}
    </section>
  );
}

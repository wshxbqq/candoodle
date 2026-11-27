import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import WorkWall from "@/components/WorkWall";
import EntryCards from "@/components/EntryCards";
import { cursorOf, listWorks } from "@/lib/works";
import { path, t, type Kind, type Lang } from "@/lib/site";

export default async function GalleryView({
  lang,
  kind,
  cursor,
}: {
  lang: Lang;
  kind: Kind | "all";
  cursor?: string;
}) {
  const d = t(lang);
  const [works, featured] = await Promise.all([
    listWorks({ kind, limit: 60, cursor: cursor ?? null }).catch(() => []),
    listWorks({ kind: "all", limit: 12 }).catch(() => []),
  ]);
  const next = works.length >= 60 ? cursorOf(works[works.length - 1]) : null;

  return (
    <>
      <SiteHeader lang={lang} active="gallery" />
      <main className="relative z-10 mx-auto max-w-[1240px] px-3 pb-10 pt-5 sm:px-5">
        <section className="reveal mb-6">
          <p className="mono mb-3 inline-flex items-center gap-2 border border-hairline bg-panel px-2 py-1 text-[10px] uppercase tracking-[0.12em] text-ink3">
            <span className="h-[5px] w-[5px] bg-gold" />
            PUBLIC ARCHIVE <span className="text-ink3/60">{"//"}</span> {String(works.length).padStart(2, "0")} {lang === "zh" ? "件作品" : "WORKS"}
          </p>
          <h1 className="font-display text-[32px] font-bold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[46px]">
            {d.home.entryGallery}
          </h1>
          <p className="mt-2 max-w-[640px] text-[15px] leading-[1.7] text-ink2">
            {lang === "zh"
              ? "所有人做出来的线稿与人生 K 线。点开任意一个，用你的浏览器现场播放。"
              : "Line art and life K-lines made by everyone. Open any work and it plays live in your browser."}
          </p>
        </section>

        <EntryCards lang={lang} active="gallery" works={featured} />

        <div className="mt-10">
          <WorkWall
            works={works}
            lang={lang}
            kind={kind}
            showFilters
            title={d.home.entryGallery}
            kicker="ARCHIVE.FEED"
          />
        </div>

        {next && (
          <div className="mt-6 flex justify-center">
            <Link
              href={`${path(lang, "/gallery")}?kind=${kind}&cursor=${encodeURIComponent(next)}`}
              className="btn h-10 px-5 text-[12.5px]"
            >
              {lang === "zh" ? "加载更多" : "Load more"}
            </Link>
          </div>
        )}
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
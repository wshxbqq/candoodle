import Image from "next/image";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import Workbench from "@/components/Workbench";
import WorkWall from "@/components/WorkWall";
import EntryCards from "@/components/EntryCards";
import { listWorks } from "@/lib/works";
import { path, t, type Kind, type Lang } from "@/lib/site";

export default async function HomeView({ lang, kind }: { lang: Lang; kind: Kind }) {
  const d = t(lang);
  const works = await listWorks({ kind: "all", limit: 12 }).catch(() => []);

  return (
    <>
      <SiteHeader lang={lang} active={kind} />
      <main className="relative z-10 mx-auto max-w-[1240px] px-3 pb-10 pt-5 sm:px-5">
        <section className="reveal relative isolate mb-8">
          <div
            aria-hidden
            className="pointer-events-none absolute -left-24 -top-24 -z-10 h-64 w-[640px] bg-[radial-gradient(closest-side,rgba(124,255,107,0.1),transparent)]"
          />
          <p className="mono mb-4 inline-flex items-center gap-2 border border-hairline bg-panel px-2 py-1 text-[10.5px] uppercase tracking-[0.12em] text-ink3">
            <span className="h-[5px] w-[5px] bg-action" />
            PLAYGROUND <span className="text-ink3/60">{"//"}</span> 3 ENTRIES
          </p>
          <div className="flex items-center gap-4 sm:gap-5">
            <Image
              src="/candoodle-mark.png"
              alt=""
              width={96}
              height={96}
              priority
              className="h-14 w-14 shrink-0 object-contain drop-shadow-[0_0_16px_rgba(223,188,117,0.2)] sm:h-20 sm:w-20"
            />
            <h1 className="font-display text-[48px] font-bold leading-[0.95] tracking-[-0.045em] text-ink sm:text-[76px]">
              {d.home.heroTitle}
              <span className="text-action">.</span>
            </h1>
          </div>
          <p className="mt-4 max-w-[660px] text-[16px] leading-[1.7] text-ink2 sm:text-[17px]">{d.home.heroSub}</p>
        </section>

        <EntryCards lang={lang} active={kind} works={works} />

        <div className="reveal mt-8" style={{ animationDelay: "220ms" }}>
          <Workbench lang={lang} kind={kind} />
        </div>

        <div className="mt-14">
          <WorkWall
            works={works}
            lang={lang}
            kind="all"
            showFilters={false}
            moreHref={path(lang, "/gallery")}
          />
        </div>

      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
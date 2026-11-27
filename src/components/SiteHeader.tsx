import Image from "next/image";
import Link from "next/link";
import { path, SITE, t, type Lang } from "@/lib/site";

export default function SiteHeader({
  lang,
  active,
}: {
  lang: Lang;
  active?: "fourier" | "kline" | "gallery" | "about";
}) {
  const d = t(lang);

  return (
    <header className="sticky top-0 z-40 border-b border-hairline-strong bg-[linear-gradient(180deg,#11161d_0%,#0b0e13_100%)] shadow-[0_14px_36px_rgba(0,0,0,0.32)]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(124,255,107,0.45),rgba(223,188,117,0.32),transparent)]"
      />
      <div className="mx-auto flex h-16 max-w-[1360px] items-center gap-3 px-3 sm:h-[72px] sm:px-6">
        <Link href={path(lang, "/")} className="group flex shrink-0 items-center gap-2.5" aria-label={SITE.name}>
          <Image
            src="/candoodle-mark.png"
            alt=""
            width={40}
            height={40}
            priority
            className="h-9 w-9 object-contain drop-shadow-[0_0_10px_rgba(223,188,117,0.18)] transition-transform duration-500 group-hover:-rotate-3 group-hover:scale-105 sm:h-10 sm:w-10"
          />
          <span className="flex flex-col leading-none">
            <span className="font-display text-[17px] font-bold tracking-[-0.01em] text-ink transition-colors group-hover:text-action sm:text-[19px]">
              {SITE.name}
            </span>
            <span className="mono mt-1 hidden text-[9px] uppercase tracking-[0.16em] text-ink3 sm:block">
              {lang === "zh" ? SITE.tagline : SITE.taglineEn}
            </span>
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-1.5">
          <Link
            href={path(lang, "/about")}
            data-active={active === "about"}
            className="link-underline px-2 py-1.5 text-[13px] text-ink2 transition-colors hover:text-ink"
          >
            {d.nav.about}
          </Link>
          <a
            href={SITE.repo}
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub"
            className="grid h-8 w-8 place-items-center border border-hairline text-ink2 transition-all duration-200 hover:-translate-y-0.5 hover:border-action/40 hover:text-ink"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
              <path
                fill="currentColor"
                d="M12 .297c-6.63 0-12 5.373-12 12c0 5.303 3.438 9.8 8.205 11.385c.6.113.82-.258.82-.577c0-.285-.01-1.04-.015-2.04c-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729c1.205.084 1.838 1.236 1.838 1.236c1.07 1.835 2.809 1.305 3.495.998c.108-.776.417-1.305.76-1.605c-2.665-.3-5.466-1.332-5.466-5.93c0-1.31.465-2.38 1.235-3.22c-.135-.303-.54-1.523.105-3.176c0 0 1.005-.322 3.3 1.23c.96-.267 1.98-.399 3-.405c1.02.006 2.04.138 3 .405c2.28-1.552 3.285-1.23 3.285-1.23c.645 1.653.24 2.873.12 3.176c.765.84 1.23 1.91 1.23 3.22c0 4.61-2.805 5.625-5.475 5.92c.42.36.81 1.096.81 2.22c0 1.606-.015 2.896-.015 3.286c0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"
              />
            </svg>
          </a>
          <Link
            href={lang === "zh" ? "/en" : "/"}
            className="mono border border-hairline px-2.5 py-[5px] text-[11px] tracking-[0.1em] text-ink2 transition-all duration-200 hover:-translate-y-0.5 hover:border-action/40 hover:text-ink"
            hrefLang={lang === "zh" ? "en" : "zh-Hans"}
          >
            {lang === "zh" ? "中 / EN" : "EN / 中"}
          </Link>
        </div>
      </div>
    </header>
  );
}
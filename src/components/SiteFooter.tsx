import Image from "next/image";
import Link from "next/link";
import { CONTACT_EMAIL, path, SITE, t, type Lang } from "@/lib/site";

export default function SiteFooter({ lang }: { lang: Lang }) {
  const d = t(lang);
  return (
    <footer className="mt-14 border-t border-hairline bg-panel2">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-2 px-3 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="mono flex items-center gap-2 text-[10.5px] uppercase tracking-[0.08em] text-ink3">
          <Image src="/candoodle-mark-128.png" alt="" width={18} height={18} className="h-[18px] w-[18px] object-contain opacity-80" />
          <span className="text-ink2">CANDOODLE</span>
          <span className="sep">{"//"}</span>
          <span>{d.footer.disclaimer}</span>
        </div>
        <div className="mono flex items-center gap-3 text-[10.5px] uppercase tracking-[0.08em] text-ink3">
          <Link href={path(lang, "/about")} className="link-underline transition-colors hover:text-ink2">
            {d.footer.about}
          </Link>
          <span>·</span>
          <Link href={path(lang, "/gallery")} className="link-underline transition-colors hover:text-ink2">
            {d.nav.gallery}
          </Link>
          <span>·</span>
          <a href={SITE.repo} target="_blank" rel="noreferrer" className="link-underline transition-colors hover:text-ink2">
            GitHub
          </a>
          <span>·</span>
          <a href={`mailto:${CONTACT_EMAIL}`} className="link-underline transition-colors hover:text-ink2">
            {CONTACT_EMAIL}
          </a>
        </div>
      </div>
    </footer>
  );
}

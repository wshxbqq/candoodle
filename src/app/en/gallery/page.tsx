import type { Metadata } from "next";
import GalleryView from "@/components/pages/GalleryView";
import type { Kind } from "@/lib/site";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Gallery",
  description: "Every public work: Fourier line art and life candlestick charts, played live in your browser.",
  alternates: { canonical: "/en/gallery", languages: { "zh-Hans": "/gallery", en: "/en/gallery" } },
};
export default async function Page({ searchParams }: { searchParams: Promise<{ kind?: string; cursor?: string }> }) {
  const sp = await searchParams;
  const kind = (sp.kind === "fourier" || sp.kind === "kline" ? sp.kind : "all") as Kind | "all";
  return <GalleryView lang="en" kind={kind} cursor={sp.cursor} />;
}

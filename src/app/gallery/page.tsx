import type { Metadata } from "next";
import GalleryView from "@/components/pages/GalleryView";
import type { Kind } from "@/lib/site";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "作品墙",
  description: "全部公开作品：傅里叶线稿与人生 K 线。点开任意一个，用浏览器现场播放。",
  alternates: { canonical: "/gallery", languages: { "zh-Hans": "/gallery", en: "/en/gallery" } },
};
export default async function Page({ searchParams }: { searchParams: Promise<{ kind?: string; cursor?: string }> }) {
  const sp = await searchParams;
  const kind = (sp.kind === "fourier" || sp.kind === "kline" ? sp.kind : "all") as Kind | "all";
  return <GalleryView lang="zh" kind={kind} cursor={sp.cursor} />;
}

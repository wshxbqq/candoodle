import type { Metadata } from "next";
import HomeView from "@/components/pages/HomeView";

export const revalidate = 30;

export const metadata: Metadata = {
  title: "人生 K 线 · 把一生画成一根 K 线",
  description: "说出一个人名或贴一段生平，模型把高潮和低谷排成 K 线，从出生开盘一直画到今天。",
  alternates: { canonical: "/", languages: { "zh-Hans": "/", en: "/en" } },
};

export default function Page() {
  return <HomeView lang="zh" kind="kline" />;
}
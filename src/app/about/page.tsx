import type { Metadata } from "next";
import AboutView from "@/components/pages/AboutView";
export const metadata: Metadata = {
  title: "玩法说明",
  description: "傅里叶画室与人生 K 线的玩法、生成时间、视频导出与内容边界。",
  alternates: { canonical: "/about", languages: { "zh-Hans": "/about", en: "/en/about" } },
};
export default function Page() {
  return <AboutView lang="zh" />;
}

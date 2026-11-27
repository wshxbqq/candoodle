import type { Metadata } from "next";
import HomeView from "@/components/pages/HomeView";

export const revalidate = 30;

export const metadata: Metadata = {
  title: "傅里叶画室 · 让模型把你画出来",
  description: "输入一句话、上传一张照片，或亲手画一个轮廓，看傅里叶圆链一笔一笔把它描出来。",
  alternates: { canonical: "/fourier", languages: { "zh-Hans": "/fourier", en: "/en/fourier" } },
};

export default function Page() {
  return <HomeView lang="zh" kind="fourier" />;
}
import type { Metadata } from "next";
import HomeView from "@/components/pages/HomeView";

export const revalidate = 30;

export const metadata: Metadata = {
  title: "Life K-Line · Turn a life into a candlestick chart",
  description: "Name a person or paste a biography, and the model lays their highs and lows out as candles.",
  alternates: { canonical: "/en", languages: { "zh-Hans": "/", en: "/en" } },
};

export default function Page() {
  return <HomeView lang="en" kind="kline" />;
}
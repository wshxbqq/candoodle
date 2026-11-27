import type { Metadata } from "next";
import HomeView from "@/components/pages/HomeView";

export const revalidate = 30;

export const metadata: Metadata = {
  title: "Fourier Studio · Let the model draw you",
  description: "Type a sentence, upload a photo, or draw an outline yourself, and watch Fourier circles trace it stroke by stroke.",
  alternates: { canonical: "/en/fourier", languages: { "zh-Hans": "/fourier", en: "/en/fourier" } },
};

export default function Page() {
  return <HomeView lang="en" kind="fourier" />;
}
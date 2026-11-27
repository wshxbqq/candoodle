import type { Metadata } from "next";
import AboutView from "@/components/pages/AboutView";
export const metadata: Metadata = {
  title: "How it works",
  description: "How Fourier Studio and Life K-Line work, generation times, video export and content boundaries.",
  alternates: { canonical: "/en/about", languages: { "zh-Hans": "/about", en: "/en/about" } },
};
export default function Page() {
  return <AboutView lang="en" />;
}

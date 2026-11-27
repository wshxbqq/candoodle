import type { Metadata } from "next";
import DetailView from "@/components/pages/DetailView";
import { getWork } from "@/lib/works";
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const work = await getWork(id).catch(() => null);
  if (!work) return { title: "Work not found" };
  const title = work.kind === "kline" ? `Life K-Line: ${work.title}` : work.title;
  return {
    title,
    description: work.summary ?? undefined,
    alternates: { canonical: `/en/p/${id}`, languages: { "zh-Hans": `/p/${id}`, en: `/en/p/${id}` } },
    openGraph: { title, description: work.summary ?? undefined, type: "article" },
  };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DetailView lang="en" id={id} />;
}

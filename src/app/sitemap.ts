import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";
import { listWorks } from "@/lib/works";

export const revalidate = 600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: SITE.url, changeFrequency: "hourly", priority: 1 },
    { url: `${SITE.url}/fourier`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${SITE.url}/gallery`, changeFrequency: "hourly", priority: 0.8 },
    { url: `${SITE.url}/about`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE.url}/en`, changeFrequency: "hourly", priority: 0.7 },
    { url: `${SITE.url}/en/fourier`, changeFrequency: "hourly", priority: 0.6 },
    { url: `${SITE.url}/en/gallery`, changeFrequency: "hourly", priority: 0.6 },
    { url: `${SITE.url}/en/about`, changeFrequency: "monthly", priority: 0.3 },
  ];

  const works = await listWorks({ kind: "all", limit: 60 }).catch(() => []);
  const workRoutes: MetadataRoute.Sitemap = works.flatMap((w) => [
    {
      url: `${SITE.url}/p/${w.id}`,
      lastModified: new Date(w.created_at),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    },
    {
      url: `${SITE.url}/en/p/${w.id}`,
      lastModified: new Date(w.created_at),
      changeFrequency: "weekly" as const,
      priority: 0.5,
    },
  ]);

  return [...staticRoutes, ...workRoutes];
}

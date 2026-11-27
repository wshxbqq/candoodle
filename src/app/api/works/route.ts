import { cursorOf, listWorks } from "@/lib/works";
import type { Kind, Lang } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const kind = (url.searchParams.get("kind") ?? "all") as Kind | "all";
  const lang = (url.searchParams.get("lang") ?? undefined) as Lang | undefined;
  const cursor = url.searchParams.get("cursor");
  const works = await listWorks({ kind, lang, cursor, limit: Number(url.searchParams.get("limit") ?? 24) }).catch(
    () => [],
  );
  return Response.json({
    works: works.map((w) => ({
      id: w.id,
      kind: w.kind,
      title: w.title,
      summary: w.summary,
      meta: w.meta,
      created_at: w.created_at,
    })),
    next: works.length ? cursorOf(works[works.length - 1]) : null,
  });
}

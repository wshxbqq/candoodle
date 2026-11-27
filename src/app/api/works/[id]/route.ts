import { getWork } from "@/lib/works";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const work = await getWork(id).catch(() => null);
  if (!work) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json({
    id: work.id,
    kind: work.kind,
    title: work.title,
    summary: work.summary,
    status: work.status,
    stage: work.stage,
    error: work.error,
    meta: work.meta,
  });
}

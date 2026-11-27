import { getWork } from "@/lib/works";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const work = await getWork(id).catch(() => null);
  if (!work || work.status !== "ready" || !work.artifact) {
    return new Response("not found", { status: 404 });
  }
  const isSvg = work.kind === "fourier";
  return new Response(work.artifact, {
    headers: {
      "Content-Type": isSvg ? "image/svg+xml; charset=utf-8" : "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=300",
    },
  });
}

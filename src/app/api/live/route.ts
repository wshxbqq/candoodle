import { liveWorks } from "@/lib/works";

export const dynamic = "force-dynamic";

export async function GET() {
  const rows = await liveWorks(8).catch(() => []);
  return Response.json({ live: rows });
}

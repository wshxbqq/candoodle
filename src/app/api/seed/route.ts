import { readFile } from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { klineMeta, normalizeKline } from "@/lib/validate";
import { seedWork } from "@/lib/works";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: Request) {
  const secret = process.env.SEED_SECRET;
  if (!secret || req.headers.get("x-seed-secret") !== secret) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }

  const file = path.join(process.cwd(), "seed", "persons.json");
  const raw = await readFile(file, "utf8");
  const persons = JSON.parse(raw) as Record<string, unknown>[];

  const results: { id: string; title: string; ok: boolean; error?: string }[] = [];
  for (const person of persons) {
    const name = String(person.person ?? "");
    const id = `k-${createHash("sha1").update(name).digest("hex").slice(0, 10)}`;
    try {
      const config = normalizeKline(person);
      const meta = klineMeta(config);
      await seedWork({
        id,
        kind: "kline",
        lang: "zh",
        title: config.person,
        summary: `${config.scope} · ${meta.from}—${meta.to}`,
        subject: config.person,
        artifact: JSON.stringify(config),
        meta,
        createdAt: new Date(Date.now() - results.length * 37 * 60 * 1000).toISOString(),
      });
      results.push({ id, title: config.person, ok: true });
    } catch (error) {
      results.push({ id, title: name, ok: false, error: (error as Error).message });
    }
  }

  return Response.json({
    total: results.length,
    ok: results.filter((r) => r.ok).length,
    failed: results.filter((r) => !r.ok),
  });
}

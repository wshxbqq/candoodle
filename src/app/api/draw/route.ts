import { randomBytes } from "node:crypto";
import { hashIp } from "@/lib/ip";
import type { Lang } from "@/lib/site";
import { normalizeSvg } from "@/lib/validate";
import { countRecent, createWork, finishWork } from "@/lib/works";

export const dynamic = "force-dynamic";

function id() {
  return randomBytes(9).toString("base64url");
}

interface Body {
  strokes?: unknown;
  lang?: string;
}

export async function POST(req: Request) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return Response.json({ error: "invalid body" }, { status: 400 });
  }

  const lang: Lang = body.lang === "en" ? "en" : "zh";
  const raw = Array.isArray(body.strokes) ? body.strokes : [];
  if (raw.length === 0 || raw.length > 24) {
    return Response.json({ error: lang === "en" ? "Draw a few strokes first" : "先在画板上画几笔" }, { status: 400 });
  }

  let total = 0;
  const strokes: number[][][] = [];
  for (const stroke of raw.slice(0, 24)) {
    if (!Array.isArray(stroke)) continue;
    const points: number[][] = [];
    for (const point of stroke.slice(0, 600)) {
      if (!Array.isArray(point) || point.length < 2) continue;
      const x = Number(point[0]);
      const y = Number(point[1]);
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      if (x < -20 || x > 1020 || y < -20 || y > 1020) continue;
      points.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
    }
    if (points.length >= 2) {
      strokes.push(points);
      total += points.length;
    }
    if (total > 1200) break;
  }

  if (!strokes.length || total < 12) {
    return Response.json({ error: lang === "en" ? "A little more — the line is too short" : "再多画几笔，线条太短了" }, { status: 400 });
  }

  let normalized;
  try {
    const polylines = strokes
      .map((points) => `<polyline points="${points.map(([x, y]) => `${x},${y}`).join(" ")}"/>`)
      .join("");
    normalized = normalizeSvg(`<svg xmlns="http://www.w3.org/2000/svg">${polylines}</svg>`);
  } catch {
    return Response.json({ error: lang === "en" ? "This drawing can't be traced" : "这个图形画不出来，再试一次" }, { status: 400 });
  }

  const limit = Number(process.env.RATE_LIMIT_PER_HOUR ?? 0);
  const ipHash = hashIp(req);
  if (limit > 0) {
    const recent = await countRecent(ipHash, 60).catch(() => 0);
    if (recent >= Math.max(limit, 20)) {
      return Response.json({ error: lang === "en" ? "Too many requests, try later" : "太频繁了，稍后再试" }, { status: 429 });
    }
  }

  const workId = id();
  const title = lang === "en" ? "Hand-drawn line art" : "手绘线稿";
  const summary =
    lang === "en"
      ? `Hand-drawn · ${normalized.strokes} strokes · ${normalized.points} points`
      : `手绘 · ${normalized.strokes} 条折线 · ${normalized.points} 个点`;

  try {
    await createWork({ id: workId, kind: "fourier", lang, title, subject: title, input_text: null, ip_hash: ipHash });
    await finishWork(workId, {
      title,
      summary,
      artifact: normalized.svg,
      meta: { strokes: normalized.strokes, points: normalized.points, captions: [] },
    });
  } catch (error) {
    return Response.json({ error: `db: ${(error as Error).message}` }, { status: 500 });
  }

  return Response.json({ id: workId });
}
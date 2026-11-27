import { randomBytes } from "node:crypto";
import { hashIp } from "@/lib/ip";
import { chat, streamChat } from "@/lib/model";
import { extractJson, extractSvg } from "@/lib/extract";
import { prompts } from "@/lib/prompts";
import { finalLine, progressLine, stageLine, waitingLine } from "@/lib/progress";
import { KINDS, type Kind, type Lang } from "@/lib/site";
import { klineMeta, normalizeKline, normalizeSvg } from "@/lib/validate";
import { countRecent, createWork, failWork, finishWork, setStage } from "@/lib/works";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

const encoder = new TextEncoder();

function id() {
  return randomBytes(9).toString("base64url");
}

interface Body {
  kind?: string;
  text?: string;
  images?: string[];
  lang?: string;
}

export async function POST(req: Request) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return Response.json({ error: "invalid body" }, { status: 400 });
  }

  const kind = body.kind as Kind;
  if (!KINDS.includes(kind)) return Response.json({ error: "unknown kind" }, { status: 400 });

  const lang: Lang = body.lang === "en" ? "en" : "zh";
  const text = (body.text ?? "").trim().slice(0, 2400);
  const images = (body.images ?? []).filter((s) => typeof s === "string" && s.startsWith("data:image/")).slice(0, 2);

  if (text.length < 2 && !images.length) {
    return Response.json({ error: lang === "en" ? "Say a little more" : "再多说一点" }, { status: 400 });
  }
  for (const img of images) {
    if (img.length > 3_500_000) {
      return Response.json({ error: lang === "en" ? "Image too large" : "图片太大" }, { status: 413 });
    }
  }

  const limit = Number(process.env.RATE_LIMIT_PER_HOUR ?? 0);
  const ipHash = hashIp(req);
  if (limit > 0) {
    const recent = await countRecent(ipHash, 60).catch(() => 0);
    if (recent >= limit) {
      return Response.json({ error: lang === "en" ? "Too many requests, try later" : "太频繁了，稍后再试" }, { status: 429 });
    }
  }

  const workId = id();
  const P = prompts(lang);

  const title = kind === "kline" ? text.slice(0, 24) : text.slice(0, 28) || (lang === "en" ? "Untitled" : "无题");

  try {
    await createWork({ id: workId, kind, lang, title, subject: text.slice(0, 80), input_text: text, ip_hash: ipHash });
  } catch (error) {
    return Response.json({ error: `db: ${(error as Error).message}` }, { status: 500 });
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const send = (event: string, data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        } catch {
          closed = true;
        }
      };
      const keepalive = setInterval(() => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(": keepalive\n\n"));
        } catch {
          closed = true;
        }
      }, 10_000);

      const ac = new AbortController();
      let heartbeat: ReturnType<typeof setInterval> | null = null;

      // Audit runs in parallel with generation: a rejection aborts the generation stream early.
      const auditPromise = chat({
        system: P.safety,
        user: `类型：${kind === "kline" ? "人物生平 K 线" : "图像线稿"}\n请求：${text || "(仅上传了图片)"}\n图片数量：${images.length}`,
        effort: "low",
        maxTokens: 400,
      })
        .then((raw) => {
          const parsed = extractJson<{ allowed?: boolean; reason?: string }>(raw);
          return { allowed: parsed.allowed !== false, reason: parsed.reason ?? "" };
        })
        .catch(() => ({ allowed: true, reason: "" }));

      let auditSettled = false;
      let auditVerdict = { allowed: true, reason: "" };
      auditPromise.then((v) => {
        auditSettled = true;
        auditVerdict = v;
      });

      send("stage", { stage: "auditing", id: workId });
      send("log", { line: stageLine(kind, "auditing", lang) });

      try {
        const system =
          kind === "kline" ? `${P.kline}\n\n${P.klineExample}` : `${P.fourier}\n\n${P.fourierExample}`;
        const user =
          kind === "kline"
            ? `请为下面这个人写人生 K 线数据：\n\n${text}`
            : `请画出：${text || "（见图片）"}`;

        let buffer = "";
        let lastSent = 0;
        let lastLogAt = 0;
        let lastLine = "";
        const generatingAt = Date.now();
        let lastOutputAt = Date.now();
        send("stage", { stage: "generating" });
        send("log", { line: stageLine(kind, "generating", lang) });
        heartbeat = setInterval(() => {
          if (Date.now() - lastOutputAt < 15_000) return;
          send("log", { line: waitingLine(kind, (Date.now() - generatingAt) / 1000, lang) });
          lastOutputAt = Date.now();
        }, 5_000);

        for await (const delta of streamChat({
          system,
          user,
          images: images.map((url) => ({ url })),
          effort: "high",
          maxTokens: 9000,
          signal: ac.signal,
        })) {
          buffer += delta;
          lastOutputAt = Date.now();
          if (auditSettled && !auditVerdict.allowed) {
            ac.abort();
            throw new RejectionError(auditVerdict.reason);
          }
          if (buffer.length - lastSent > 240) {
            lastSent = buffer.length;
            send("stage", { stage: "generating", chars: buffer.length });
          }
          const now = Date.now();
          if (now - lastLogAt > 700) {
            const line = progressLine(kind, buffer, lang);
            if (line && line !== lastLine) {
              lastLine = line;
              send("log", { line });
            }
            lastLogAt = now;
          }
        }

        const verdict = await auditPromise;
        if (!verdict.allowed) throw new RejectionError(verdict.reason);

        if (heartbeat) { clearInterval(heartbeat); heartbeat = null; }
        send("stage", { stage: "parsing" });
        send("log", { line: stageLine(kind, "parsing", lang) });
        await setStage(workId, "parsing").catch(() => {});

        if (kind === "fourier") {
          const normalized = normalizeSvg(extractSvg(buffer));
          send("log", { line: finalLine(kind, normalized.strokes, lang) });
          send("stage", { stage: "captioning" });
          send("log", { line: stageLine(kind, "captioning", lang) });
          let caption = { title: title, summary: "", lines: [] as { at: number; text: string }[] };
          try {
            const raw = await chat({
              system: P.caption,
              user: `用户请求：${text}\n\n最终 SVG：\n${normalized.svg.slice(0, 6000)}`,
              effort: "low",
              maxTokens: 900,
            });
            const parsed = extractJson<{ title?: string; summary?: string; lines?: { at?: number; text?: string }[] }>(raw);
            const lines = (parsed.lines ?? [])
              .filter((l) => typeof l?.text === "string" && l.text.trim())
              .map((l, i, arr) => ({
                at: Math.min(0.95, Math.max(0, Number(l.at) || i / Math.max(1, arr.length))),
                text: String(l.text).slice(0, 60),
              }))
              .slice(0, 5)
              .sort((a, b) => a.at - b.at);
            caption = {
              title: (parsed.title ?? title).slice(0, 24),
              summary: (parsed.summary ?? "").slice(0, 80),
              lines,
            };
          } catch {
            // captions are decorative — never fail the work over them
          }

          await finishWork(workId, {
            title: caption.title,
            summary: caption.summary,
            artifact: normalized.svg,
            meta: {
              strokes: normalized.strokes,
              points: normalized.points,
              captions: caption.lines,
            },
          });
        } else {
          const config = normalizeKline(extractJson(buffer));
          send("log", { line: finalLine(kind, config.events.length, lang) });
          const meta = klineMeta(config);
          await finishWork(workId, {
            title: config.person,
            summary: `${config.scope} · ${meta.from}—${meta.to}`,
            artifact: JSON.stringify(config),
            meta,
          });
        }

        send("done", { id: workId });
      } catch (error) {
        const err = error as Error;
        if (err instanceof RejectionError) {
          await failWork(workId, err.message, "rejected").catch(() => {});
          send("rejected", { reason: err.message });
        } else if (err.name === "AbortError") {
          await failWork(workId, "aborted").catch(() => {});
          send("error", { code: "ABORTED", retryable: true });
        } else {
          await failWork(workId, err.message.slice(0, 400)).catch(() => {});
          send("error", { code: "FAILED", message: err.message.slice(0, 200), retryable: true });
        }
      } finally {
        if (heartbeat) clearInterval(heartbeat);
        clearInterval(keepalive);
        closed = true;
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

class RejectionError extends Error {}

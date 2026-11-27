import { extractSvg } from "./extract";

const ALLOWED_TAG = /^<polyline\b/i;

export interface NormalizedSvg {
  svg: string;
  strokes: number;
  points: number;
}

function readPoints(tag: string): [number, number][] {
  const attr = /points\s*=\s*"([^"]*)"/i.exec(tag)?.[1];
  if (!attr) return [];
  const pts: [number, number][] = [];
  const chunks = attr.trim().split(/\s+/);
  for (const chunk of chunks) {
    const [xs, ys] = chunk.split(",");
    const x = Number(xs);
    const y = Number(ys);
    if (Number.isFinite(x) && Number.isFinite(y)) pts.push([x, y]);
  }
  return pts;
}

/**
 * Rebuild a canonical SVG from whatever the model produced.
 * Anything that is not a polyline is dropped; coordinates are refitted to a 0..400 box.
 */
export function normalizeSvg(raw: string): NormalizedSvg {
  const svg = extractSvg(raw);
  const tags = svg.match(/<polyline\b[^>]*>/gi) ?? [];
  const strokes: [number, number][][] = [];
  for (const tag of tags) {
    if (!ALLOWED_TAG.test(tag)) continue;
    const pts = readPoints(tag);
    if (pts.length >= 2) strokes.push(pts);
  }
  if (!strokes.length) throw new Error("模型没有输出可用的折线");

  // Guard rails: too many strokes or points makes the epicycle animation unreadable and slow.
  const capped = strokes.slice(0, 40);
  const totalPoints = capped.reduce((n, s) => n + s.length, 0);
  const stride = totalPoints > 600 ? Math.ceil(totalPoints / 600) : 1;
  const thinned = capped.map((s) => (stride === 1 ? s : s.filter((_, i) => i % stride === 0 || i === s.length - 1)));

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const s of thinned) {
    for (const [x, y] of s) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
  const w = maxX - minX || 1;
  const h = maxY - minY || 1;
  const scale = 360 / Math.max(w, h);
  const ox = 20 + (360 - w * scale) / 2;
  const oy = 20 + (360 - h * scale) / 2;
  const round = (v: number) => Math.round(v * 10) / 10;

  let points = 0;
  const body = thinned
    .map((s) => {
      const coords = s
        .map(([x, y]) => {
          points++;
          return `${round((x - minX) * scale + ox)},${round((y - minY) * scale + oy)}`;
        })
        .join(" ");
      return `<polyline points="${coords}"/>`;
    })
    .join("");

  const out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" fill="none" stroke="#DFBC75" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  return { svg: out, strokes: thinned.length, points };
}

export interface KlinePhase {
  name: string;
  glyph: string;
  role: string;
}

export interface KlineEvent {
  year: number;
  phase: string;
  label: string;
  title: string;
  detail: string;
  close: number;
  beats: number;
}

export interface KlineConfig {
  profile: "beat";
  person: string;
  scope: string;
  birthYear: number;
  initialScore: number;
  bpm: number;
  phases: KlinePhase[];
  events: KlineEvent[];
}

const BEATS = [2, 4, 6, 8, 16];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Coerce whatever the model produced into something the K-line compiler will accept.
 * The renderer throws on a single bad glyph or an unknown phase, so every field is repaired here.
 */
export function normalizeKline(raw: unknown): KlineConfig {
  const input = raw as Record<string, unknown>;
  if (!input || typeof input !== "object") throw new Error("模型没有输出 JSON 对象");
  if (input.refused === true) throw new Error(String(input.reason ?? "这个题目做不了"));

  const person = String(input.person ?? "").trim();
  if (!person) throw new Error("缺少人物名称");

  const rawPhases = Array.isArray(input.phases) ? input.phases : [];
  const phases: KlinePhase[] = [];
  const seen = new Set<string>();
  for (const p of rawPhases) {
    const obj = p as Record<string, unknown>;
    const name = String(obj.name ?? "").trim().slice(0, 6);
    if (!name || seen.has(name)) continue;
    seen.add(name);
    const chars = Array.from(String(obj.glyph ?? name));
    phases.push({
      name,
      glyph: chars[0] ?? Array.from(name)[0],
      role: String(obj.role ?? "").trim().slice(0, 16) || name,
    });
    if (phases.length === 4) break;
  }
  if (phases.length < 2) throw new Error("阶段不足");
  const phaseNames = new Set(phases.map((p) => p.name));

  const rawEvents = Array.isArray(input.events) ? input.events : [];
  const events: KlineEvent[] = [];
  for (const e of rawEvents) {
    const obj = e as Record<string, unknown>;
    const year = Number(obj.year);
    if (!Number.isFinite(year)) continue;
    const title = String(obj.title ?? "").trim();
    if (!title) continue;
    const phaseRaw = String(obj.phase ?? "").trim();
    const phase = phaseNames.has(phaseRaw) ? phaseRaw : phases[0].name;
    const beatsRaw = Number(obj.beats);
    const beats = BEATS.includes(beatsRaw) ? beatsRaw : 4;
    const closeRaw = Number(obj.close);
    const close = Number.isFinite(closeRaw) ? Math.round(clamp(closeRaw, 5, 2000)) : 100;
    events.push({
      year: Math.round(year),
      phase,
      label: String(obj.label ?? "").trim().slice(0, 5) || title.slice(0, 3),
      title: title.slice(0, 16),
      detail: String(obj.detail ?? "").trim().slice(0, 90),
      close,
      beats,
    });
  }
  if (events.length < 6) throw new Error("事件太少");

  events.sort((a, b) => a.year - b.year);
  const trimmed = events.slice(0, 22);
  // The renderer requires the first candle to be the opening (birth) at the initial score.
  trimmed[0] = { ...trimmed[0], close: 100, label: trimmed[0].label || "出生", beats: 4 };
  const usedPhases = new Set(trimmed.map((e) => e.phase));
  const finalPhases = phases.filter((p) => usedPhases.has(p.name));
  if (finalPhases.length < 2) {
    for (const p of phases) if (!usedPhases.has(p.name) && finalPhases.length < 2) finalPhases.push(p);
  }

  const birthYear = Number(input.birthYear);
  return {
    profile: "beat",
    person,
    scope: String(input.scope ?? "").trim().slice(0, 24) || person,
    birthYear: Number.isFinite(birthYear) ? Math.round(birthYear) : trimmed[0].year,
    initialScore: 100,
    bpm: 112.5,
    phases: finalPhases.slice(0, 4),
    events: trimmed,
  };
}

export function klineMeta(config: KlineConfig) {
  const closes = config.events.map((e) => e.close);
  return {
    events: config.events.length,
    phases: config.phases.length,
    from: config.events[0].year,
    to: config.events[config.events.length - 1].year,
    high: Math.max(...closes),
    low: Math.min(...closes),
    series: closes,
    years: config.events.map((e) => e.year),
  };
}

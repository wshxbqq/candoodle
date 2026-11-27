import type { Kind, Lang } from "./site";

/** Turn a partial model buffer into a short, human-readable progress line. */
export function progressLine(kind: Kind, buffer: string, lang: Lang): string {
  if (kind === "kline") {
    const person = /"person"\s*:\s*"([^"]{1,24})"/.exec(buffer)?.[1];
    const matches = [...buffer.matchAll(/"title"\s*:\s*"([^"]{1,24})"/g)];
    const titles = matches.slice(-3).map((match) => match[1]);
    if (matches.length > 0) {
      const label = titles.join("、");
      return lang === "zh"
        ? `已排出 ${matches.length} 个节点：${label}…`
        : `${matches.length} nodes so far: ${label}…`;
    }
    if (person) {
      return lang === "zh" ? `正在写「${person}」的一生…` : `Writing the life of ${person}…`;
    }
    return lang === "zh" ? "正在读你的描述…" : "Reading your description…";
  }

  const strokes = (buffer.match(/<polyline\b/gi) ?? []).length;
  const points = (buffer.match(/-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?/g) ?? []).length;
  if (strokes > 0) {
    return lang === "zh"
      ? `已起草 ${strokes} 条折线 · ${points} 个点`
      : `${strokes} strokes · ${points} points so far`;
  }
  return lang === "zh" ? "正在起草轮廓…" : "Sketching the outline…";
}

export function waitingLine(kind: Kind, seconds: number, lang: Lang): string {
  const n = Math.max(1, Math.round(seconds));
  if (lang === "zh") {
    return kind === "kline" ? `模型仍在推理…已等 ${n}s` : `模型仍在构图…已等 ${n}s`;
  }
  return kind === "kline" ? `Still reasoning… ${n}s` : `Still composing… ${n}s`;
}

export function stageLine(kind: Kind, stage: string, lang: Lang): string | null {
  const zh: Record<string, string> = {
    auditing: "正在检查内容…",
    generating: kind === "kline" ? "模型开始排 K 线…" : "模型开始作画…",
    parsing: kind === "kline" ? "正在整理 K 线节点…" : "正在整理折线…",
    captioning: "正在写解说…",
  };
  const en: Record<string, string> = {
    auditing: "Checking content…",
    generating: kind === "kline" ? "Laying out the candles…" : "Starting the drawing…",
    parsing: kind === "kline" ? "Assembling the nodes…" : "Assembling strokes…",
    captioning: "Writing captions…",
  };
  return (lang === "zh" ? zh : en)[stage] ?? null;
}

export function finalLine(kind: Kind, count: number, lang: Lang): string {
  if (kind === "kline") {
    return lang === "zh" ? `K 线数据齐了 · ${count} 个节点` : `Candle data complete · ${count} nodes`;
  }
  return lang === "zh" ? `线稿齐了 · ${count} 条折线` : `Line art complete · ${count} strokes`;
}
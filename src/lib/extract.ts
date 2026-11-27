/** Pull the first balanced JSON object out of a model response that may include prose or code fences. */
export function extractJson<T = unknown>(raw: string): T {
  let text = raw.trim();
  const fence = /```(?:json|JSON)?\s*([\s\S]*?)```/.exec(text);
  if (fence) text = fence[1].trim();

  const start = text.search(/[[{]/);
  if (start === -1) throw new Error("no json found");
  const openCh = text[start];
  const closeCh = openCh === "{" ? "}" : "]";
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === openCh) depth++;
    else if (ch === closeCh) {
      depth--;
      if (depth === 0) {
        return JSON.parse(text.slice(start, i + 1)) as T;
      }
    }
  }
  throw new Error("unbalanced json");
}

/** Pull the outermost <svg>…</svg> block. */
export function extractSvg(raw: string): string {
  const m = /<svg[\s\S]*?<\/svg>/i.exec(raw);
  if (!m) throw new Error("no svg found");
  return m[0];
}

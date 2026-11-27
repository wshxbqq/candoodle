const BASE = process.env.LLM_BASE_URL ?? "";
const KEY = process.env.LLM_API_KEY ?? "";
const MODEL = process.env.LLM_MODEL ?? "";

export const MODEL_NAME = MODEL;

function assertConfig() {
  if (!BASE) throw new Error("LLM_BASE_URL is not configured");
  assertConfig();
  if (!MODEL) throw new Error("LLM_MODEL is not configured");
}

export type Effort = "low" | "medium" | "high";

export interface ImageInput {
  /** data URL, e.g. data:image/png;base64,.... */
  url: string;
}

export interface ChatOptions {
  system: string;
  user: string;
  images?: ImageInput[];
  effort?: Effort;
  maxTokens?: number;
  signal?: AbortSignal;
  temperature?: number;
}

function buildBody(opts: ChatOptions, stream: boolean) {
  const content: unknown[] = [{ type: "text", text: opts.user }];
  for (const img of opts.images ?? []) {
    content.push({ type: "image_url", image_url: { url: img.url } });
  }
  return {
    model: MODEL,
    stream,
    reasoning: { effort: opts.effort ?? "high" },
    max_tokens: opts.maxTokens ?? 8000,
    messages: [
      { role: "system", content: opts.system },
      {
        role: "user",
        content: opts.images?.length ? content : opts.user,
      },
    ],
  };
}

/** Non-streaming call. Used for the safety check and for retries. */
export async function chat(opts: ChatOptions): Promise<string> {
  assertConfig();
  const res = await fetch(`${BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(buildBody(opts, false)),
    signal: opts.signal,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`model ${res.status}: ${text.slice(0, 300)}`);
  }
  const json = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return json.choices?.[0]?.message?.content ?? "";
}

/** Streaming call — yields text deltas. */
export async function* streamChat(opts: ChatOptions): AsyncGenerator<string, void, unknown> {
  assertConfig();
  const res = await fetch(`${BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(buildBody(opts, true)),
    signal: opts.signal,
  });
  if (!res.ok || !res.body) {
    const text = await res.text().catch(() => "");
    throw new Error(`model ${res.status}: ${text.slice(0, 300)}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const raw of lines) {
      const line = raw.trim();
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      try {
        const obj = JSON.parse(payload) as {
          choices?: { delta?: { content?: string } }[];
        };
        const delta = obj.choices?.[0]?.delta?.content;
        if (delta) yield delta;
      } catch {
        // ignore malformed keep-alive fragments
      }
    }
  }
}

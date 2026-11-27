import { db } from "./db";
import type { Kind, Lang } from "./site";

export interface Work {
  id: string;
  kind: Kind;
  lang: Lang;
  title: string;
  summary: string | null;
  subject: string | null;
  input_text: string | null;
  artifact: string | null;
  meta: Record<string, unknown> | null;
  status: "generating" | "ready" | "failed" | "rejected";
  stage: string | null;
  error: string | null;
  is_seed: boolean;
  views: number;
  created_at: string;
}

const SELECT = `
  id, kind, lang, title, summary, subject, input_text, artifact, meta,
  status, stage, error, is_seed, views, created_at
`;

export async function createWork(input: {
  id: string;
  kind: Kind;
  lang: Lang;
  title: string;
  subject?: string | null;
  input_text?: string | null;
  ip_hash?: string | null;
}): Promise<void> {
  const sql = await db();
  await sql`
    insert into works (id, kind, lang, title, subject, input_text, status, stage, ip_hash)
    values (${input.id}, ${input.kind}, ${input.lang}, ${input.title},
            ${input.subject ?? null}, ${input.input_text ?? null}, 'generating', 'generating',
            ${input.ip_hash ?? null})
  `;
}

export async function setStage(id: string, stage: string): Promise<void> {
  const sql = await db();
  await sql`update works set stage = ${stage} where id = ${id}`;
}

export async function finishWork(
  id: string,
  payload: { title: string; summary: string; artifact: string; meta: Record<string, unknown> },
): Promise<void> {
  const sql = await db();
  await sql`
    update works
       set status = 'ready', stage = 'done', title = ${payload.title},
           summary = ${payload.summary}, artifact = ${payload.artifact},
           meta = ${sql.json(payload.meta)}
     where id = ${id}
  `;
}

export async function failWork(id: string, error: string, status: "failed" | "rejected" = "failed"): Promise<void> {
  const sql = await db();
  await sql`update works set status = ${status}, stage = ${status}, error = ${error} where id = ${id}`;
}

export async function getWork(id: string): Promise<Work | null> {
  const sql = await db();
  const rows = await sql.unsafe<Work[]>(`select ${SELECT} from works where id = $1 limit 1`, [id]);
  return rows[0] ?? null;
}

export async function listWorks(opts: {
  kind?: Kind | "all";
  lang?: Lang;
  limit?: number;
  cursor?: string | null;
}): Promise<Work[]> {
  const sql = await db();
  const limit = Math.min(60, opts.limit ?? 24);
  const kind = opts.kind && opts.kind !== "all" ? opts.kind : null;

  let seedCursor: boolean | null = null;
  let timeCursor: string | null = null;
  if (opts.cursor) {
    const [first, second] = opts.cursor.split("|");
    if (second) {
      seedCursor = first === "1";
      timeCursor = second;
    } else {
      seedCursor = false;
      timeCursor = first;
    }
  }

  // User-made works first, curated seeds last. Within each group, newest first.
  const rows = await sql.unsafe<Work[]>(
    `select ${SELECT} from works
      where status = 'ready'
        and ($1::text is null or kind = $1)
        and ($2::text is null or lang = $2)
        and ($3::boolean is null or is_seed > $3 or (is_seed = $3 and created_at < $4::timestamptz))
    order by is_seed asc, created_at desc
      limit $5`,
    [kind, opts.lang ?? null, seedCursor, timeCursor, limit],
  );
  return rows;
}

export function cursorOf(work: Work): string {
  return `${work.is_seed ? "1" : "0"}|${new Date(work.created_at).toISOString()}`;
}

export async function liveWorks(limit = 8): Promise<{ id: string; kind: string; title: string; started: number }[]> {
  const sql = await db();
  const rows = await sql.unsafe<{ id: string; kind: string; title: string; started: number }[]>(
    `select id, kind, title, extract(epoch from created_at)::int as started
       from works
      where status = 'generating' and created_at > now() - interval '6 minutes'
      order by created_at desc limit $1`,
    [limit],
  );
  return rows;
}

export async function bumpViews(id: string): Promise<void> {
  const sql = await db();
  await sql`update works set views = views + 1 where id = ${id}`;
}

export async function countRecent(ipHash: string, minutes = 60): Promise<number> {
  const sql = await db();
  const rows = await sql.unsafe<{ n: string }[]>(
    `select count(*)::text as n from works
      where ip_hash = $1 and created_at > now() - ($2 || ' minutes')::interval`,
    [ipHash, String(minutes)],
  );
  return Number(rows[0]?.n ?? 0);
}

export async function seedWork(input: {
  id: string;
  kind: Kind;
  lang: Lang;
  title: string;
  summary: string;
  subject: string;
  artifact: string;
  meta: Record<string, unknown>;
  createdAt?: string;
}): Promise<void> {
  const sql = await db();
  await sql`
    insert into works (id, kind, lang, title, summary, subject, artifact, meta, status, stage, is_seed, created_at)
    values (${input.id}, ${input.kind}, ${input.lang}, ${input.title}, ${input.summary},
            ${input.subject}, ${input.artifact}, ${sql.json(input.meta)}, 'ready', 'done', true,
            ${input.createdAt ?? new Date().toISOString()})
    on conflict (id) do update
      set title = excluded.title, summary = excluded.summary,
          artifact = excluded.artifact, meta = excluded.meta, status = 'ready'
  `;
}

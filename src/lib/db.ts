import postgres from "postgres";

type Sql = ReturnType<typeof postgres>;

const globalForDb = globalThis as unknown as { __sql?: Sql; __schema?: Promise<void> };

function client(): Sql {
  if (!globalForDb.__sql) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not configured");
    globalForDb.__sql = postgres(url, {
      max: 3,
      idle_timeout: 20,
      connect_timeout: 15,
      ssl: url.includes("sslmode=require") || url.includes("neon.tech") ? "require" : undefined,
    });
  }
  return globalForDb.__sql;
}

export async function db(): Promise<Sql> {
  const sql = client();
  if (!globalForDb.__schema) {
    globalForDb.__schema = (async () => {
      await sql`
        create table if not exists works (
          id          text primary key,
          kind        text not null,
          lang        text not null default 'zh',
          title       text not null,
          summary     text,
          subject     text,
          input_text  text,
          artifact    text,
          meta        jsonb,
          status      text not null default 'generating',
          stage       text,
          error       text,
          is_seed     boolean not null default false,
          views       integer not null default 0,
          ip_hash     text,
          created_at  timestamptz not null default now()
        )
      `;
      await sql`create index if not exists works_feed on works (status, created_at desc)`;
      await sql`create index if not exists works_kind_feed on works (kind, status, created_at desc)`;
      await sql`create index if not exists works_live on works (status, created_at desc)`;
    })();
  }
  await globalForDb.__schema;
  return sql;
}

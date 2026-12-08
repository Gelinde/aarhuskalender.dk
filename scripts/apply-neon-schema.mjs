import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const { Client } = pg;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function readEnv(file) {
  const env = {};
  const text = fs.readFileSync(path.join(root, file), "utf8");
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!match) continue;
    env[match[1]] = match[2].replace(/^"|"$/g, "");
  }
  return env;
}

function clientConfig(connectionString) {
  const cleaned = connectionString
    .replace(/[?&]sslmode=[^&]*/gi, "")
    .replace(/[?&]channel_binding=[^&]*/gi, "")
    .replace(/\?$/, "");
  return {
    connectionString: cleaned,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 15000,
  };
}

const env = readEnv(".env.local");
const connectionString = env.DATABASE_URL_UNPOOLED || env.POSTGRES_URL_NON_POOLING || env.DATABASE_URL;
if (!connectionString) throw new Error("Missing DATABASE_URL");

const client = new Client(clientConfig(connectionString));
await client.connect();

const existing = await client.query(
  `select to_regclass('public.activities') as activities, to_regclass('public.venues') as venues`,
);

if (existing.rows[0]?.activities) {
  console.log("Schema already exists on Neon. Skipping migrations.");
} else {
  const files = fs
    .readdirSync(path.join(root, "supabase/migrations"))
    .filter((name) => name.endsWith(".sql"))
    .sort();

  await client.query("begin");
  try {
    await client.query(`
      do $$
      begin
        if not exists (select 1 from pg_roles where rolname = 'anon') then
          create role anon nologin;
        end if;
        if not exists (select 1 from pg_roles where rolname = 'authenticated') then
          create role authenticated nologin;
        end if;
      end
      $$;
    `);

    for (const file of files) {
      const sql = fs.readFileSync(path.join(root, "supabase/migrations", file), "utf8");
      await client.query(sql);
      console.log(`Applied ${file}`);
    }
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  }
}

const tables = await client.query(`
  select table_name
  from information_schema.tables
  where table_schema = 'public' and table_type = 'BASE TABLE'
  order by table_name
`);
console.log(`Public tables: ${tables.rows.map((row) => row.table_name).join(", ")}`);

const counts = await client.query(`
  select
    (select count(*) from categories) as categories,
    (select count(*) from areas) as areas
`);
console.log(`Seed counts: ${JSON.stringify(counts.rows[0])}`);

const schemas = await client.query(
  `select nspname from pg_namespace where nspname like '%auth%' or nspname = 'public' order by 1`,
);
console.log(`Schemas: ${schemas.rows.map((row) => row.nspname).join(", ")}`);

await client.end();

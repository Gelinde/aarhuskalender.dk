import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "pg";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = process.argv[3] ? process.argv[2] : path.resolve(here, "..");
const file = process.argv[3] ?? process.argv[2];
if (!file) throw new Error("Usage: node scripts/apply-sql.mjs [project-root] <sql-file>");

const env = Object.fromEntries(
  fs
    .readFileSync(path.join(root, ".env.local"), "utf8")
    .split(/\r?\n/)
    .flatMap((line) => {
      const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (!match) return [];
      return [[match[1], match[2].replace(/^"|"$/g, "")]];
    }),
);

const raw = env.POSTGRES_URL_NON_POOLING || env.POSTGRES_URL || env.DATABASE_URL;
if (!raw) throw new Error("Missing Postgres URL");

const connectionString = raw.replace(/[?&]sslmode=[^&]*/gi, "").replace(/\?$/, "");
const sql = fs.readFileSync(path.join(root, file), "utf8");
const client = new Client({
  connectionString,
  ssl: { rejectUnauthorized: false },
});

await client.connect();
await client.query(sql);
await client.end();
console.log(`Applied ${file}`);

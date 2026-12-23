// Kullanım: DATABASE_URL tanımlıyken  npm run db:migrate
import { readFileSync } from "node:fs";
import pg from "pg";

const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
if (!url) {
  console.error("DATABASE_URL tanımlı değil. (vercel env pull .env.local ile alabilirsin)");
  process.exit(1);
}

console.log("1/2 Better Auth tabloları…");
const { getMigrations } = await import("better-auth/db/migration");
const authPool = new pg.Pool({ connectionString: url });
const { runMigrations, toBeCreated, toBeAdded } = await getMigrations({
  database: authPool,
  emailAndPassword: { enabled: true },
});
console.log("oluşturulacak:", toBeCreated.map((t) => t.table), "eklenecek:", toBeAdded.map((t) => t.table));
await runMigrations();
await authPool.end();

console.log("2/2 progress tablosu…");
const pool = new pg.Pool({ connectionString: url });
await pool.query(readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8"));
await pool.end();
console.log("Tamam.");

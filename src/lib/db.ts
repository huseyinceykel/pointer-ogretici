import { Pool } from "pg";

const g = globalThis as unknown as { __pgPool?: Pool };

/** Sunucusuz ortamda bağlantıyı yeniden kullanır. DATABASE_URL yoksa null döner (misafir/yerel mod). */
export function getPool(): Pool | null {
  const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (!url) return null;
  if (!g.__pgPool) {
    g.__pgPool = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 20_000 });
  }
  return g.__pgPool;
}

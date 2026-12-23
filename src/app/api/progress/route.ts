import { headers } from "next/headers";
import { getAuth } from "@/lib/auth";
import { getPool } from "@/lib/db";
import { KEY_RE, mergeItem, type ProgressItem, type ProgressMap } from "@/lib/progress-types";

export const dynamic = "force-dynamic";

async function currentUser() {
  const pool = getPool();
  const auth = getAuth();
  if (!pool || !auth) return { pool: null, userId: null };
  const session = await auth.api.getSession({ headers: await headers() });
  return { pool, userId: session?.user.id ?? null };
}

export async function GET() {
  const { pool, userId } = await currentUser();
  if (!pool) return Response.json({ error: "db" }, { status: 503 });
  if (!userId) return Response.json({ error: "auth" }, { status: 401 });
  const { rows } = await pool.query<{ key: string; data: ProgressItem }>("SELECT key, data FROM progress WHERE user_id = $1", [userId]);
  const items: ProgressMap = {};
  for (const r of rows) items[r.key] = r.data;
  return Response.json({ items }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(req: Request) {
  const { pool, userId } = await currentUser();
  if (!pool) return Response.json({ error: "db" }, { status: 503 });
  if (!userId) return Response.json({ error: "auth" }, { status: 401 });

  let body: { items?: ProgressMap };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "json" }, { status: 400 });
  }
  const entries = Object.entries(body.items ?? {});
  if (entries.length === 0 || entries.length > 300) return Response.json({ error: "size" }, { status: 400 });
  const now = Date.now();
  for (const [k, v] of entries) {
    const okShape =
      typeof v === "object" &&
      v !== null &&
      typeof v.at === "number" &&
      Number.isFinite(v.at) &&
      (v.done === undefined || typeof v.done === "boolean") &&
      (v.attempts === undefined || (Number.isInteger(v.attempts) && v.attempts >= 0 && v.attempts < 10000)) &&
      (v.firstTry === undefined || typeof v.firstTry === "boolean") &&
      (v.rv === undefined || (Number.isInteger(v.rv) && v.rv >= 0 && v.rv < 10000)) &&
      (v.data === undefined ||
        (typeof v.data === "object" &&
          v.data !== null &&
          Object.keys(v.data).length <= 24 &&
          Object.entries(v.data).every(([dk, dv]) => /^[a-z0-9_]{1,16}$/.test(dk) && typeof dv === "number" && Number.isFinite(dv) && Math.abs(dv) < 100000)));
    if (!KEY_RE.test(k) || k.length > 80 || !okShape || JSON.stringify(v).length > 2000) {
      return Response.json({ error: "invalid" }, { status: 400 });
    }
    // saati ileri alınmış kayıtlar sonsuza dek kazanmasın
    v.at = Math.min(v.at, now + 5 * 60_000);
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows: cnt } = await client.query<{ n: string }>("SELECT count(*) AS n FROM progress WHERE user_id = $1", [userId]);
    if (Number(cnt[0].n) + entries.length > 1500) {
      await client.query("ROLLBACK");
      return Response.json({ error: "limit" }, { status: 429 });
    }
    const keys = entries.map(([k]) => k);
    const { rows } = await client.query<{ key: string; data: ProgressItem }>(
      "SELECT key, data FROM progress WHERE user_id = $1 AND key = ANY($2) FOR UPDATE",
      [userId, keys],
    );
    const existing = new Map(rows.map((r) => [r.key, r.data]));
    for (const [k, v] of entries) {
      const merged = mergeItem(existing.get(k), v)!;
      await client.query(
        `INSERT INTO progress (user_id, key, data, updated_at) VALUES ($1, $2, $3, now())
         ON CONFLICT (user_id, key) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
        [userId, k, JSON.stringify(merged)],
      );
    }
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("progress put", e);
    return Response.json({ error: "server" }, { status: 500 });
  } finally {
    client.release();
  }
  return Response.json({ ok: true });
}

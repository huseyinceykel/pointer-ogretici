import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { getPool } from "./db";

function create() {
  const pool = getPool();
  if (!pool || !process.env.BETTER_AUTH_SECRET) return null;
  return betterAuth({
    database: pool,
    secret: process.env.BETTER_AUTH_SECRET,
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      autoSignIn: true,
    },
    session: {
      expiresIn: 60 * 60 * 24 * 90, // 90 gün: öğrenci tekrar tekrar giriş yapmak zorunda kalmasın
      updateAge: 60 * 60 * 24,
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    plugins: [nextCookies()],
  });
}

type Auth = NonNullable<ReturnType<typeof create>>;
const g = globalThis as unknown as { __auth?: Auth | null };

/** DATABASE_URL yoksa null: uygulama misafir (yalnızca bu cihazda ilerleme) modunda çalışır. */
export function getAuth(): Auth | null {
  if (g.__auth === undefined) g.__auth = create();
  return g.__auth;
}

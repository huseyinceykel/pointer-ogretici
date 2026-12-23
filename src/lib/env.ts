/** Giriş/ilerleme senkronu için sunucu veritabanı tanımlı mı? (yalnızca sunucuda çağır) */
export function authEnabled(): boolean {
  return !!(process.env.DATABASE_URL ?? process.env.POSTGRES_URL) && !!process.env.BETTER_AUTH_SECRET;
}

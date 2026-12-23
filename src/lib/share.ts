/** Atölye kodunu bağlantıyla paylaşma: kod, URL parçasında (#k=...) base64url olarak taşınır; sunucuya gitmez. */
export function encodeShare(code: string, watch: string[] = []): string {
  const bytes = new TextEncoder().encode(JSON.stringify({ c: code, w: watch }));
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeShare(hash: string): { code: string; watch: string[] } | null {
  const m = /^#k=([A-Za-z0-9_-]+)$/.exec(hash);
  if (!m || m[1].length > 40_000) return null;
  try {
    const b64 = m[1].replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const o = JSON.parse(new TextDecoder().decode(bytes));
    if (typeof o.c !== "string" || o.c.length > 20_000) return null;
    const watch = Array.isArray(o.w) ? o.w.filter((x: unknown): x is string => typeof x === "string").slice(0, 8) : [];
    return { code: o.c, watch };
  } catch {
    return null;
  }
}

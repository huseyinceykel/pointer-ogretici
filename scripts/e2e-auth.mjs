// Hesap akışı: kayıt → ilerleme kaydı sunucuya yazılır → yeni (temiz) tarayıcıda giriş → ilerleme geri gelir.
// Kullanım: BASE=https://... CHROME_PATH=... node --env-file=.env.local scripts/e2e-auth.mjs   (test hesabı sonunda silinir)
import puppeteer from "puppeteer-core";
import pg from "pg";
import { randomBytes } from "node:crypto";

const BASE = process.env.BASE ?? "http://localhost:3000";
const CHROME = process.env.CHROME_PATH;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (n, ok, x = "") => { if (!ok) fails++; console.log(`${ok ? "✓" : "✗"} ${n}${x ? " — " + x : ""}`); };
const email = `e2e-${randomBytes(4).toString("hex")}@example.com`;
const password = randomBytes(12).toString("hex");

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });
const newCtxPage = async () => { const c = await browser.createBrowserContext(); const p = await c.newPage(); await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true }); return p; };
const text = (p) => p.evaluate(() => document.body.innerText);
const click = (p, t) => p.evaluate((t) => { const b = [...document.querySelectorAll("button,a")].find((x) => x.textContent.trim().includes(t)); b?.click(); return !!b; }, t);
const typeInto = async (p, sel, v) => { await p.click(sel); await p.type(sel, v); };

try {
  // 1) kayıt
  const a = await newCtxPage();
  await a.goto(`${BASE}/giris`, { waitUntil: "networkidle0" });
  await click(a, "Kayıt");
  await sleep(200);
  const nameSel = 'input[autocomplete="name"], input[name="name"]';
  if (await a.$(nameSel)) await typeInto(a, nameSel, "E2E Test");
  await typeInto(a, 'input[type="email"]', email);
  await typeInto(a, 'input[type="password"]', password);
  await a.evaluate(() => document.querySelector('button[type="submit"]').click());
  await a.waitForFunction(() => location.pathname === "/", { timeout: 15000 }).catch(() => {});
  check("kayıttan sonra ana sayfaya yönlendi", new URL(a.url()).pathname === "/", a.url());

  // 2) bir alıştırmayı yanlış yap → deneme sunucuya yazılsın
  await a.goto(`${BASE}/modul/pointer-temelleri?s=ex-star-trace`, { waitUntil: "networkidle0" });
  await a.evaluate(() => { const w = [...document.querySelectorAll('[role="radio"]')].find((b) => b.textContent.trim() !== "9"); w?.click(); });
  await sleep(2500);
  const sess = await a.evaluate(async () => (await (await fetch("/api/auth/get-session")).json()));
  check("oturum açık (get-session kullanıcı döndürür)", !!sess?.user?.email, sess?.user ? "evet" : "hayır");
  const srv = await a.evaluate(async () => (await fetch("/api/progress")).json());
  const keys = Object.keys(srv?.items ?? srv ?? {});
  check("ilerleme sunucuya yazıldı", keys.length > 0, keys.slice(0, 3).join(","));

  // 3) temiz tarayıcıda giriş → ilerleme geri gelir
  const b = await newCtxPage();
  await b.goto(`${BASE}/giris`, { waitUntil: "networkidle0" });
  await typeInto(b, 'input[type="email"]', email);
  await typeInto(b, 'input[type="password"]', password);
  await b.evaluate(() => document.querySelector('button[type="submit"]').click());
  await b.waitForFunction(() => location.pathname === "/", { timeout: 15000 }).catch(() => {});
  await sleep(2500);
  const srv2 = await b.evaluate(async () => (await fetch("/api/progress")).json());
  check("yeni cihazda giriş: ilerleme sunucudan geldi", Object.keys(srv2?.items ?? srv2 ?? {}).length > 0);
  const local = await b.evaluate(() => Object.keys(localStorage).filter((k) => /progress|ilerleme|pointer/i.test(k)).length);
  check("yeni cihazda yerel depoya eşitlendi", local > 0, `${local} anahtar`);

  // 4) yanlış şifre
  const c = await newCtxPage();
  await c.goto(`${BASE}/giris`, { waitUntil: "networkidle0" });
  await typeInto(c, 'input[type="email"]', email);
  await typeInto(c, 'input[type="password"]', "yanlis-sifre-123");
  await c.evaluate(() => document.querySelector('button[type="submit"]').click());
  await sleep(1500);
  check("yanlış şifre Türkçe hata verir", /hatalı/.test(await text(c)));
} finally {
  await browser.close();
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  const r = await pool.query('DELETE FROM "user" WHERE email = $1 RETURNING id', [email]);
  if (r.rows[0]) await pool.query("DELETE FROM progress WHERE user_id = $1", [r.rows[0].id]);
  await pool.end();
  console.log("test hesabı silindi:", r.rowCount);
}
console.log(fails ? `${fails} KONTROL BAŞARISIZ` : "HEPSİ TAMAM");
process.exit(fails ? 1 : 0);

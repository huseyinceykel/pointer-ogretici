// Uçtan uca duman testi (gerçek Chrome, mobil boyut). Kullanım: BASE=http://localhost:3201 node scripts/e2e-all.mjs
import puppeteer from "puppeteer-core";

const BASE = process.env.BASE ?? "http://localhost:3201";
const CHROME = process.env.CHROME_PATH ?? "C:\\Users\\husey\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, extra = "") => {
  results.push(ok);
  console.log(`${ok ? "✓" : "✗"} ${name}${extra ? " — " + extra : ""}`);
};

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });
const ctx = await browser.createBrowserContext();
const page = await ctx.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const pageErrors = [];
const failed = [];
page.on("pageerror", (e) => pageErrors.push(e.message));
page.on("response", (r) => r.status() >= 400 && failed.push(`${r.status()} ${r.url().replace(BASE, "")}`));

const text = () => page.evaluate(() => document.body.innerText);
const clickBtn = (t, exact = false) =>
  page.evaluate(
    (t, exact) => {
      const b = [...document.querySelectorAll("button,a")].find((x) => (exact ? x.textContent.trim() === t : x.textContent.trim().includes(t)));
      b?.click();
      return !!b;
    },
    t,
    exact,
  );
const go = async (path) => {
  await page.goto(BASE + path, { waitUntil: "networkidle0" });
  await sleep(200);
};

// 1) ana sayfa, giriş arayüzü kapalı
await go("/");
let t = await text();
check("ana sayfa açılır", /bellekte görerek/.test(t));
// Veritabanı tanımlıysa giriş arayüzü açık, tanımsızsa gizli ve "yakında" yazar; ikisi de geçerli.
const authOn = await page.evaluate(async () => (await fetch("/api/auth/get-session")).status === 200);
if (authOn) {
  check("giriş açık: Giriş bağlantısı görünür", await page.evaluate(() => !![...document.querySelectorAll("a")].find((x) => x.textContent.trim() === "Giriş")));
  check("giriş sayfasında e-posta ve şifre alanı var", await (async () => { await go("/giris"); return await page.evaluate(() => !!document.querySelector('input[type="email"]') && !!document.querySelector('input[type="password"]')); })());
} else {
  check("veritabanı yokken Giriş düğmesi gizli", !/^Giriş$/m.test(t));
  check("giriş sayfası 'yakında' diyor", await (async () => { await go("/giris"); return /yakında/.test(await text()); })());
}
check("gereksiz 4xx/5xx istek yok", failed.filter((f) => !f.includes("favicon")).length === 0, failed.join(", "));

// 2) alıştırma: 1. yanlışta vurgulu bellek ipucu, 3. yanlışta çözüm
await go("/modul/pointer-temelleri?s=ex-star-trace");
const wrongPick = async () =>
  page.evaluate(() => {
    const opts = [...document.querySelectorAll('[role="radio"]')].filter((b) => !b.disabled);
    // doğru cevap "9": onu atla
    const w = opts.find((b) => b.textContent.trim() !== "9");
    w?.click();
    return !!w;
  });
await wrongPick();
await sleep(300);
t = await text();
check("1. yanlış: geri bildirim kutusu açılır", /Henüz değil/.test(t));
check("1. yanlış: değerleri gizli bellek ipucu", /Bellek ipucu/.test(t));
await wrongPick();
await sleep(200);
t = await text();
check("2. yanlış: ipucu", /İpucu:/.test(t));
await wrongPick();
await sleep(300);
t = await text();
check("3. yanlış: doğru cevap ve çözümlü açıklama", /Doğru cevap yukarıda işaretlendi/.test(t) && /Çalıştır ve bellekte gör|Tekrar dene/.test(t));
const prog = await page.evaluate(() => localStorage.getItem("ptr-progress-v1"));
check("deneme ve yanılgı yerelde kaydedildi", !!prog && prog.includes("e:m2-e12") && prog.includes("m-star"));

// 3) tekrar modu zayıf noktayı listeler ve oturum açar
await go("/tekrar");
t = await text();
check("tekrar: zayıf soru bekliyor", /soru tekrar bekliyor/.test(t), t.slice(0, 0));
await clickBtn("Zayıf noktalarımı tekrar et");
await sleep(300);
t = await text();
check("tekrar oturumu başladı", /Soru 1 \//.test(t));

// 4) ön test: 6 ifade + 8 soru
await go("/olcek");
await clickBtn("Ön testi başlat");
await sleep(200);
for (let i = 0; i < 6; i++) {
  await page.evaluate((i) => {
    const groups = document.querySelectorAll('[role="radiogroup"]');
    groups[i]?.querySelectorAll('[role="radio"]')[2].click();
  }, i);
}
await clickBtn("Devam: sorulara geç");
await sleep(300);
await page.evaluate(() => {
  document.querySelectorAll("section").forEach((s) => s.querySelector('[role="radiogroup"] [role="radio"]')?.click());
});
await sleep(200);
await clickBtn("Testi bitir ve kaydet");
await sleep(400);
t = await text();
check("ön test kaydedildi ve sonuç tablosu görünür", /Test puanı/.test(t));
const prog2 = await page.evaluate(() => localStorage.getItem("ptr-progress-v1"));
check("ön test yerelde saklandı (t:pre)", !!prog2 && prog2.includes("t:pre"));

// 5) sunum modu
await go("/modul/bellek-modeli?s=demo-1");
await clickBtn("Sunum modu");
await sleep(200);
const present = await page.evaluate(() => document.documentElement.dataset.present);
check("sunum modu açılır", present === "1");
const before = await text();
await page.keyboard.press("ArrowRight");
await sleep(200);
const after = await text();
check("sunum modunda → ile görselleştirici ilerler", before !== after);
await page.keyboard.press("Escape");
await sleep(200);
check("Esc sunum modundan çıkar", (await page.evaluate(() => document.documentElement.dataset.present)) === undefined);

// 6) atölye: sonsuz döngü donmaz; paylaşım bağlantısı
await go("/atolye");
await page.$eval("textarea", (el) => {
  const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
  set.call(el, "int main() {\n    for (;;) {}\n    return 0;\n}\n");
  el.dispatchEvent(new Event("input", { bubbles: true }));
});
const t0 = Date.now();
await clickBtn("Çalıştır");
await page.waitForFunction(() => /hatayla bitiyor/.test(document.body.innerText), { timeout: 20000 }).catch(() => {});
await clickBtn("Hataya git");
await sleep(300);
t = await text();
check("sonsuz döngü sekmeyi dondurmadan hata verir", /sonsuz döngü/.test(t), `${Date.now() - t0} ms`);
await page.$eval("textarea", (el) => {
  const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
  set.call(el, "#include <stdio.h>\nint main() {\n    int ç = 1;\n    return 0;\n}\n");
  el.dispatchEvent(new Event("input", { bubbles: true }));
});
await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent.includes("Bağlantıyı kopyala"))?.click());
await sleep(300);
const hash = await page.evaluate(() => location.hash);
check("paylaşım bağlantısı URL parçasına yazıldı", hash.startsWith("#k="), hash.slice(0, 12));

// 7) çevrimdışı: servis çalışanı kurulsun, sonra ağ kapalıyken açılsın
await go("/");
await page.evaluate(() => navigator.serviceWorker?.ready);
await sleep(2500);
await page.setOfflineMode(true);
let offlineOk = false;
try {
  await page.goto(BASE + "/modul/pointer-temelleri?s=ex-star-trace", { waitUntil: "domcontentloaded", timeout: 15000 });
  await sleep(500);
  t = await text();
  offlineOk = /Pointer temelleri/.test(t);
} catch (e) {
  offlineOk = false;
}
check("çevrimdışıyken (sorgu parçasıyla) modül sayfası açılır", offlineOk);
await page.setOfflineMode(false);

// 8) 404 sayfası
await go("/yok-boyle-bir-sayfa");
t = await text();
check("404 sayfası Türkçe", /Bu adres boş çıktı/.test(t));

check("sayfa JS hatası yok", pageErrors.length === 0, pageErrors.slice(0, 3).join(" | "));
await browser.close();
const bad = results.filter((x) => !x).length;
console.log(bad ? `\n${bad} KONTROL BAŞARISIZ` : "\nTüm kontroller geçti.");
process.exit(bad ? 1 : 0);

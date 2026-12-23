// Kodlama görevini gerçek tarayıcıda (mobil boyutta) çöz: yaz → çalıştır → sonucu doğrula.
import puppeteer from "puppeteer-core";

const BASE = process.env.BASE ?? "http://localhost:3100";
const CHROME = process.env.CHROME_PATH ?? "C:\\Users\\husey\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe";
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const errs = [];
page.on("pageerror", (e) => errs.push(e.message));

const text = () => page.evaluate(() => document.body.innerText);
const clickText = (t) =>
  page.evaluate((t) => {
    const b = [...document.querySelectorAll("button")].find((x) => x.textContent.trim().includes(t));
    b?.click();
    return !!b;
  }, t);

await page.goto(`${BASE}/modul/pointer-temelleri?s=kod-ikiye-katla`, { waitUntil: "networkidle0" });

// 1) boş iskelet: başarısız olmalı
await clickText("Çalıştır ve sına");
await new Promise((r) => setTimeout(r, 400));
let t = await text();
console.log("iskelet sonucu:", /sınama geçti/.test(t) ? "başarısız (beklenen)" : "?? " + t.slice(0, 80));

// 2) sembol çubuğu: '*' düğmesi imlece ekler
await page.click("textarea");
await page.keyboard.down("Control");
await page.keyboard.press("End");
await page.keyboard.up("Control");
const lenBefore = await page.$eval("textarea", (el) => el.value.length);
await page.$eval('button[aria-label="* ekle"]', (b) => b.click());
await new Promise((r) => setTimeout(r, 200));
const hasStar = (await page.$eval("textarea", (el) => el.value.length)) === lenBefore + 1;
console.log("sembol çubuğu çalışıyor:", hasStar);

// 3) çözümü yaz
await page.$eval("textarea", (el) => {
  const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
  set.call(el, "#include <stdio.h>\n\nvoid ikiyeKatla(int *p) {\n    *p = *p * 2;\n}\n");
  el.dispatchEvent(new Event("input", { bubbles: true }));
});
await clickText("Çalıştır ve sına");
await new Promise((r) => setTimeout(r, 600));
t = await text();
console.log("çözüm sonucu:", /Tüm sınamalar geçti/.test(t) ? "BAŞARILI" : "BAŞARISIZ: " + t.slice(t.indexOf("sınama") - 40, t.indexOf("sınama") + 200));

await page.screenshot({ path: "../_shots/kod-sonuc-m.png", fullPage: false });
// 4) ilerleme kaydedildi mi (yerel)
const saved = await page.evaluate(() => localStorage.getItem("ptr-progress-v1"));
console.log("ilerleme kaydı:", saved && saved.includes("kod-ikiye-katla") ? "var" : "YOK");
console.log("sayfa hataları:", errs.length ? errs.join("; ") : "yok");
await browser.close();

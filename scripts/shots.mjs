// Gerçek Chrome ile mobil/masaüstü ekran görüntüsü ve etkileşim testi.
// Kullanım: node scripts/shots.mjs [baseUrl]
import puppeteer from "puppeteer-core";
import { mkdirSync } from "node:fs";

const BASE = process.argv[2] ?? "http://localhost:3200";
const CHROME = process.env.CHROME_PATH ?? "C:\\Users\\husey\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe";
const OUT = new URL("../../_shots/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });
const problems = [];

async function open(vp, path, name) {
  const page = await browser.newPage();
  await page.setViewport(vp);
  page.on("pageerror", (e) => problems.push(`${name}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && problems.push(`${name} console: ${m.text()}`));
  await page.goto(BASE + path, { waitUntil: "networkidle0" });
  return page;
}

const click = async (page, text) => {
  const ok = await page.evaluate((t) => {
    const b = [...document.querySelectorAll("button,a")].find((x) => x.textContent.trim().startsWith(t));
    if (b) b.click();
    return !!b;
  }, text);
  if (!ok) problems.push(`buton yok: ${text}`);
  await new Promise((r) => setTimeout(r, 250));
};

const overflow = (page, name) =>
  page.evaluate(() => {
    const w = document.documentElement.clientWidth;
    const bad = [];
    document.querySelectorAll("body *").forEach((e) => {
      const r = e.getBoundingClientRect();
      if (r.width > 0 && r.right > w + 1 && !e.closest(".code-view, pre, .arrow-layer, svg")) bad.push(`${e.tagName}.${String(e.className).slice(0, 40)} sağ=${Math.round(r.right)}`);
    });
    return { w, sw: document.documentElement.scrollWidth, bad: bad.slice(0, 6) };
  }).then((r) => (r.sw > r.w + 1 || r.bad.length ? problems.push(`${name} yatay taşma: ${JSON.stringify(r)}`) : null));

const mobile = { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const desktop = { width: 1366, height: 900, deviceScaleFactor: 1 };

for (const [vp, tag] of [[mobile, "m"], [desktop, "d"]]) {
  let p = await open(vp, "/", `ana-${tag}`);
  await overflow(p, `ana-${tag}`);
  await p.screenshot({ path: OUT + `ana-${tag}.png`, fullPage: true });
  await p.close();

  p = await open(vp, "/modul/pointer-temelleri?s=demo-1", `demo-${tag}`);
  for (let i = 0; i < 3; i++) await click(p, "İleri");
  await overflow(p, `demo-${tag}`);
  await p.screenshot({ path: OUT + `demo-${tag}.png`, fullPage: false });
  await p.close();

  p = await open(vp, "/modul/pointer-temelleri?s=ex-copy", `alistirma-${tag}`);
  await p.screenshot({ path: OUT + `alistirma-${tag}-1.png`, fullPage: true });
  // yanlış şık seç (ilk görünen)
  await p.evaluate(() => document.querySelector('[role="radio"]').click());
  await new Promise((r) => setTimeout(r, 300));
  await overflow(p, `alistirma-${tag}`);
  await p.screenshot({ path: OUT + `alistirma-${tag}-2.png`, fullPage: true });
  await p.close();

  p = await open(vp, "/yanilgilar", `yanilgi-${tag}`);
  await overflow(p, `yanilgi-${tag}`);
  await p.screenshot({ path: OUT + `yanilgi-${tag}.png`, fullPage: false });
  await p.close();
}

await browser.close();
console.log(problems.length ? "SORUNLAR:\n" + problems.join("\n") : "Sorun yok.");

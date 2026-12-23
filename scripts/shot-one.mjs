// Tek sayfa ekran görüntüsü: node scripts/shot-one.mjs <yol> <ad> [genişlik=390] [İleri tıklama sayısı=0] [tamsayfa=0]
import puppeteer from "puppeteer-core";

const [path, name, width = "390", clicks = "0", full = "0"] = process.argv.slice(2);
const BASE = process.env.BASE ?? "http://localhost:3100";
const CHROME = process.env.CHROME_PATH ?? "C:\\Users\\husey\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe";
const w = Number(width);

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.setViewport({ width: w, height: w < 600 ? 844 : 900, deviceScaleFactor: w < 600 ? 2 : 1, isMobile: w < 600, hasTouch: w < 600 });
if (process.env.MEMVIEW) await page.evaluateOnNewDocument((v) => localStorage.setItem("ptr-memview-v1", v), process.env.MEMVIEW);
page.on("pageerror", (e) => console.log("pageerror:", e.message));
await page.goto(BASE + path, { waitUntil: "networkidle0" });
for (let i = 0; i < Number(clicks); i++) {
  await page.evaluate(() => {
    const b = [...document.querySelectorAll("button")].find((x) => /^(İleri|Baştan)/.test(x.textContent.trim()) && x.className.includes("btn-primary") && x.getAttribute("aria-label") === "Bir adım ileri");
    b?.click();
  });
  await new Promise((r) => setTimeout(r, 120));
}
await new Promise((r) => setTimeout(r, 400));
const el = await page.$("section[aria-live]");
if (el && full === "0") {
  await el.screenshot({ path: `../_shots/${name}.png` });
} else {
  await page.screenshot({ path: `../_shots/${name}.png`, fullPage: full === "1" });
}
await browser.close();
console.log("ok", name);

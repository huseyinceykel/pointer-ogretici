// Paylaşım görseli (public/og.png, 1200x630) üretir. Kullanım: node scripts/make-og.mjs
import puppeteer from "puppeteer-core";

const CHROME = process.env.CHROME_PATH ?? "C:\\Users\\husey\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe";
const html = `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;background:#fbfaf8;font-family:Segoe UI,system-ui,sans-serif;color:#1c1c1f;display:flex;align-items:center;padding:0 80px;gap:56px}
.logo{flex:none;width:200px;height:200px;border-radius:44px;background:#3a5bd9;color:#fff;display:grid;place-items:center;font:700 96px Consolas,monospace}
h1{margin:0;font-size:68px;line-height:1.08;letter-spacing:-1px}h1 span{color:#3a5bd9}
p{margin:20px 0 0;font-size:30px;color:#6a6a73;line-height:1.4}
.cells{display:flex;gap:12px;margin-top:34px}.c{border:3px solid #d4d1c8;border-radius:12px;padding:8px 18px;font:700 28px Consolas,monospace;background:#fff}
.c.p{border-color:#3a5bd9;color:#3a5bd9}</style>
<div class="logo">*p</div>
<div><h1>İşaretçileri <span>bellekte görerek</span> öğren</h1>
<p>C/C++ pointer'larını adım adım izle, tahmin et, kodla.<br>Kastamonu Üniversitesi · Bilgisayar Mühendisliği</p>
<div class="cells"><div class="c">x = 10</div><div class="c p">p → 0x61fefc</div></div></div>`;

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.setViewport({ width: 1200, height: 630 });
await page.setContent(html);
await page.screenshot({ path: new URL("../public/og.png", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1") });
await browser.close();
console.log("public/og.png hazır");

import puppeteer from "puppeteer-core";
const b = await puppeteer.launch({ executablePath: "C:\\Users\\husey\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe", headless: true, args: ["--no-sandbox"] });
const p = await b.newPage();
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await p.goto((process.env.BASE ?? "http://localhost:3100") + "/modul/dinamik-bellek?s=kod-genislet", { waitUntil: "networkidle0" });
await p.$eval("textarea", (el) => {
  const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
  set.call(el, "#include <stdio.h>\n#include <stdlib.h>\n\nint *genislet(int *a, int n) {\n    int *b = (int *)malloc(2 * n * sizeof(int));\n    for (int i = 0; i < n; i++) b[i] = a[i];\n    return b;\n}\n");
  el.dispatchEvent(new Event("input", { bubbles: true }));
});
await p.evaluate(() => [...document.querySelectorAll("button")].find((x) => x.textContent.includes("Çalıştır ve sına")).click());
await new Promise((r) => setTimeout(r, 700));
const el = await p.evaluateHandle(() => document.querySelector('[role="status"]'));
await el.asElement().scrollIntoView();
await p.screenshot({ path: "../_shots/kod-fail-m.png" });
await b.close();

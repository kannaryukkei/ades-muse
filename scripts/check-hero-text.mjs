import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage();
await p.goto('http://127.0.0.1:8125/index.html', { waitUntil: 'domcontentloaded' });
await p.waitForTimeout(1500);
const t = await p.evaluate(() => document.querySelector('.hero').innerText);
console.log(JSON.stringify(t.slice(0, 700)));
await b.close();

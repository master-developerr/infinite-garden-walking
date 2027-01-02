import pkg from '/opt/node-tools/node_modules/playwright/index.js'; const { chromium } = pkg;
const [W, H, out, ...times] = process.argv.slice(2); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: +W, height: +H } })).newPage(); const logs = []; p.on('pageerror', (e) => logs.push('ERR ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') logs.push('CON ' + m.text()); });
await p.goto('http://127.0.0.1:5174/?v=' + Date.now()); await p.waitForFunction(() => document.documentElement.dataset.scene === 'ready', null, { timeout: 120000 }); await p.waitForFunction(() => !document.documentElement.classList.contains('loading'), null, { timeout: 120000 });
await p.evaluate(() => { window.intro.walk.go = false; });
for (const t of times) { await p.evaluate((t) => { const d = window.intro.desert; d.seek(+t); window.intro.redraw(); }, t); await p.waitForTimeout(500); await p.screenshot({ path: `./shots/${out}-${t}.png` }); }
console.log(logs.join('\n')); await b.close();

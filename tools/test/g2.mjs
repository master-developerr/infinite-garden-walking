// usage: node g.mjs W H port 'plan'   plan: comma list: turn:U  adv:SEC  shot:NAME  now:U (snap)  eval:JS
import pkg from '/opt/node-tools/node_modules/playwright/index.js'; const { chromium } = pkg;
const [W, H, port, plan, dpr = '1'] = process.argv.slice(2); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: +dpr })).newPage(); const logs = []; p.on('pageerror', (e) => logs.push('ERR ' + e.message)); p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) logs.push(m.type() + ' ' + m.text().slice(0, 300)); });
await p.goto(`http://127.0.0.1:${port}/?v=` + Date.now()); await p.waitForFunction(() => document.documentElement.dataset.scene === 'ready', null, { timeout: 180000 });
await p.evaluate(() => document.querySelector('#globe').scrollIntoView({ block: 'center' })); const t0 = Date.now();
await p.waitForFunction(() => window.planetDebug, null, { timeout: 240000 }); console.log('planet built in', Date.now() - t0, 'ms');
await p.evaluate(() => { const d = window.planetDebug; d.run(false); d.userTurn = d.turn; d.turn = () => {}; d.run = () => {}; });
const box = await p.evaluate(() => { const r = document.querySelector('#globe').getBoundingClientRect(), h = innerHeight; const y = Math.max(0, r.y), b = Math.min(h, r.y + r.height); return { x: Math.max(0, r.x), y, width: Math.min(r.width, innerWidth), height: b - y }; }); console.log('box', JSON.stringify(box));
import fs from 'fs'; console.log('READY'); fs.writeFileSync('/tmp/g.ready','1');
while (true) { if (!fs.existsSync('/tmp/g.cmd')) { await new Promise((r) => setTimeout(r, 300)); continue; } const cur = fs.readFileSync('/tmp/g.cmd', 'utf8').trim(); fs.unlinkSync('/tmp/g.cmd'); if (cur === 'quit') break; let out = ''; const log = console.log; console.log = (...x) => { out += x.join(' ') + '\n'; }; try {
for (const a of cur.split('|')) { const [k, v] = [a.slice(0, a.indexOf(':')), a.slice(a.indexOf(':') + 1)];
  if (k === 'turn') await p.evaluate((u) => window.planetDebug.userTurn(+u, false), v); else if (k === 'now') await p.evaluate((u) => window.planetDebug.userTurn(+u, true), v);
  else if (k === 'adv') await p.evaluate((s) => window.planetDebug.advance(+s), v);
  else if (k === 'eval') console.log(await p.evaluate(v));
  else if (k === 'shot') { await p.locator('#globe').screenshot({ path: `./shots/${v}.png`, timeout: 180000 }); } }
} catch (e) { out += 'ERR ' + e.message + '\n'; } console.log = log; fs.writeFileSync('/tmp/g.out', out + 'DONE\n'); }
await b.close();

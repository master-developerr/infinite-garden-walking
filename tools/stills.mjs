// The still pictures that stand in where the scene cannot run (no WebGL, no scripts), taken from the scene itself. Run it again whenever the opening looks different.
// node tools/stills.mjs [http://localhost:5174/] [folder for the png files], then python tools/stills.py turns them into images/scene/*.webp and images/share.jpg (the picture of a shared link). Needs playwright and Chrome.
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { join } from 'node:path';
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright'), [url = 'http://localhost:5174/', out = 'reference'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--force_high_performance_gpu'] });
const SHOTS = [['first', 1600, 1000, 0], ['first-square', 1200, 1200, 0], ['first-tall', 390, 845, 0, 2], ['numbers', 2400, 1350, 1], ['share', 1200, 630, 0]];
for (const [name, width, height, near, deviceScaleFactor = 1] of SHOTS.filter(([n]) => !process.env.ONLY || process.env.ONLY.split(',').includes(n))) {
  const c = await b.newContext({ viewport: { width, height }, deviceScaleFactor }), p = await c.newPage(); await p.goto(url); await p.waitForFunction(() => window.intro && !document.documentElement.classList.contains('loading'), null, { timeout: 30000 }); await p.waitForTimeout(6000);
  if (near) await p.evaluate(() => scrollTo({ top: document.querySelector('#numbers-at').getBoundingClientRect().top + scrollY, behavior: 'instant' })), await p.waitForTimeout(3500);
  await p.evaluate((n) => intro.hold(n), near); await p.addStyleTag({ content: `#bar, #bar *, #say, #edge, .made, .tie, #numbers > *, #services, ::-webkit-scrollbar { visibility: hidden !important; } html { scrollbar-width: none; }` }); await p.waitForTimeout(400);
  if (name === 'share') await p.evaluate(async () => { const i = new Image(); i.src = './images/logo.svg'; i.style.cssText = 'position: fixed; z-index: 99; top: 43px; left: 449px; width: 302px; height: auto; visibility: visible'; document.body.append(i); await i.decode(); });       // the picture of a shared link carries the logo
  await p.screenshot({ path: join(out, `_still_${name}.png`), clip: near ? { x: 0, y: 0, width: 760, height: 1350 } : undefined }); console.log(name); await c.close();
}
await b.close();

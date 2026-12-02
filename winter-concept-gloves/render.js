// Renders the typography layer for each concept as:
//   overlay-XX.png  -> transparent 1080x1350 PNG to drop over the generated scene
//   preview-XX.png  -> layout mock (icy gradient + product photo) to check type placement
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const PROD = 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'product-cutout.png')).toString('base64');

const HERO = '#B9773E';   // camel suede, sampled from the product (replaces the guide's green)
const NAVY = '#1F3A5F';

const concepts = [
  { id: '01', name: 'Glove Mountain', l1: 'CONQUER', l2: 'EVERY PEAK.', accent: 'P', sub: 'Every stitch is a run.',
    tags: ['DEFY THE FREEZE', 'CARVED IN SUEDE', 'WARMTH IN MOTION'], align: 'left', top: true },
  { id: '02', name: 'Grip Wall', l1: 'GRIP', l2: 'THE COLD.', accent: 'G', sub: 'Hold on to warmth.',
    tags: ['TOUCH THE SUMMIT', 'BUILT TO HOLD', 'WARMTH IN EVERY GRIP'], align: 'center', top: true },
  { id: '03', name: 'Glove Refuge', l1: 'WARMTH', l2: 'HAS AN ADDRESS.', accent: 'W', sub: 'Winter, held gently.',
    tags: ['SHELTER FROM THE FREEZE', 'SOFT AS SNOWFALL', 'COME IN FROM THE COLD'], align: 'left', top: true },
  { id: '04', name: 'Glove Sled', l1: 'RIDE', l2: 'BEYOND THE COLD.', accent: 'R', sub: 'Winter feels lighter.',
    tags: ['DEFY THE FREEZE', 'IGNITED BY PLAY', 'WARMTH IN MOTION'], align: 'left', top: true },
];

function html(c, preview) {
  const first = c.l1.slice(1); c.accent = c.l1[0];
  const productLayer = preview ? `
    <div class="bg"></div>
    <img class="prod" src="${PROD}">` : '';
  return `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@500;800;900&family=Playfair+Display:ital,wght@1,700&display=swap" rel="stylesheet">
<style>
  html,body{margin:0;width:1080px;height:1350px;background:transparent;overflow:hidden;font-family:Montserrat,sans-serif}
  .bg{position:absolute;inset:0;background:linear-gradient(180deg,#cfe3f2 0%,#eaf3fa 55%,#ffffff 100%)}
  .prod{position:absolute;width:620px;left:230px;top:430px;transform:rotate(-8deg);filter:drop-shadow(0 30px 40px rgba(31,58,95,.25))}
  .meta{position:absolute;top:56px;font-size:20px;font-weight:600;letter-spacing:.32em;color:${NAVY}}
  .meta.l{left:64px}.meta.r{right:64px;letter-spacing:.18em}
  .head{position:absolute;top:130px;left:64px;right:64px;text-align:${c.align}}
  .h{font-weight:900;font-size:88px;line-height:.98;white-space:nowrap;color:${NAVY};letter-spacing:-.01em;text-transform:uppercase}
  .acc{font-family:'Playfair Display',serif;font-style:italic;font-weight:700;color:${HERO};font-size:106px;text-transform:none;margin-right:2px}
  .sub{margin-top:22px;font-size:28px;font-weight:500;color:${NAVY};opacity:.85;letter-spacing:.02em}
  .vert{position:absolute;right:40px;top:50%;transform:translateY(-50%) rotate(90deg);transform-origin:center;
        font-size:16px;font-weight:600;letter-spacing:.6em;color:${NAVY};white-space:nowrap;display:flex;align-items:center;gap:22px;right:-120px}
  .vert i{display:inline-block;width:120px;height:1.5px;background:${NAVY};opacity:.6}
  .foot{position:absolute;bottom:52px;left:64px;right:64px;display:flex;justify-content:space-between;
        font-size:16px;font-weight:600;letter-spacing:.28em;color:${NAVY}}
</style></head><body>
${productLayer}
<div class="meta l">WINTER CONCEPT</div><div class="meta r">12/2026</div>
<div class="head">
  <div class="h"><span class="acc">${c.accent}</span>${first}<br>${c.l2}</div>
  <div class="sub">${c.sub}</div>
</div>
<div class="vert">WINTER <i></i> WARMTH</div>
<div class="foot">${c.tags.map(t => `<span>${t}</span>`).join('')}</div>
</body></html>`;
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
  for (const c of concepts) {
    for (const preview of [false, true]) {
      await page.setContent(html(c, preview), { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      const out = path.join(__dirname, `${preview ? 'preview' : 'overlay'}-${c.id}.png`);
      await page.screenshot({ path: out, omitBackground: !preview });
    }
  }
  await browser.close();
})();

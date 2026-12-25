// Draws the app icon and splash from the game's own pixel art: node scripts/icon.cjs (needs Playwright)
const { chromium } = require('playwright');
const { readFileSync, writeFileSync } = require('node:fs');
const path = require('node:path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const art = readFileSync(path.join(__dirname, '../game/art.js'), 'utf8');
  const out = await p.evaluate((src) => {
    const api = new Function(`${src};return{face,drawHero,paint}`)();
    const make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
    const icon = make(1024, 1024), c = icon.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.fillStyle = '#3a2c98'; c.fillRect(0, 0, 1024, 1024);
    // sun rays in the same pixel grid as the hero
    c.fillStyle = '#5442c0';
    for (let y = 0; y < 52; y++) for (let x = 0; x < 52; x++) {
      if (Math.floor(((Math.atan2(y - 30, x - 26) + Math.PI) / Math.PI) * 8) % 2) c.fillRect(x * 20 - 8, y * 20 - 8, 20, 20);
    }
    const f = make(48, 48);
    api.paint(f.getContext('2d'), api.face('#7848d8', 'Midnight', { head: 'band' }), 48);
    c.drawImage(f, 32, 64, 960, 960);
    const sp = make(640, 720), s = sp.getContext('2d'), h = make(64, 72);
    s.imageSmoothingEnabled = false;
    api.drawHero(h, { gi: '#7848d8', hair: 'Midnight', blade: 1, t: 0, w: { head: 'band' } });
    s.drawImage(h, 0, 0, 640, 720);
    return [icon, sp].map((x) => x.toDataURL().split(',')[1]);
  }, art);
  ['icon.png', 'splash.png'].forEach((f, i) => writeFileSync(path.join(__dirname, '../assets', f), Buffer.from(out[i], 'base64')));
  await b.close();
})();

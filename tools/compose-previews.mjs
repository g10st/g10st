// Composes the project boards in ../assets from real screenshots of each live site.
// Screens are captured at 1440×900 @2x (desktop) and 390×844 @3x (mobile) into ./captures/.
// Run: cd tools && npm install && npm run previews
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(here, '../assets');
const CAP = path.resolve(here, 'captures');
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';

const woff2 = (pkg, file) => fs.readFileSync(path.join(here, 'node_modules/@fontsource', pkg, 'files', file)).toString('base64');
const face = (family, pkg, file, weight = 400) => `@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/woff2;base64,${woff2(pkg, file)}) format('woff2')}`;
const FONTS = [
  face('Instrument Serif', 'instrument-serif', 'instrument-serif-latin-400-normal.woff2'),
  face('Plex Sans', 'ibm-plex-sans', 'ibm-plex-sans-latin-400-normal.woff2'),
  face('Plex Mono', 'ibm-plex-mono', 'ibm-plex-mono-latin-400-normal.woff2'),
].join('');
const img = (f) => `data:image/png;base64,${fs.readFileSync(path.join(CAP, f)).toString('base64')}`;

const PROJECTS = [
  {
    out: 'project-advance.webp',
    name: 'ADVANCE',
    desc: 'Pre-launch site for a private class-video library for martial-arts academies',
    url: 'advancecombat.com',
    meta: 'Design and code, 2026',
    desktop: 'advance-desktop-hero.png',
    mobile: 'advance-mobile-hero.png',
  },
  {
    out: 'project-faisao-bjj.webp',
    name: 'Faisão BJJ',
    desc: 'Website for a jiu-jitsu academy in Amarante, Portugal',
    url: 'g10st.github.io/faisaobjj',
    meta: 'Design and code, 2026',
    desktop: 'faisao-desktop-projeto.png',
    mobile: 'faisao-mobile-horarios.png',
  },
];

const board = (p) => `<!doctype html><meta charset="utf-8"><style>${FONTS}
*{margin:0;box-sizing:border-box}
html,body{background:transparent}
.board{width:1200px;padding:48px 48px 44px;background:#15181B;border-radius:8px;color:#E9ECEA}
.screens{display:flex;gap:20px}
.screens img{display:block;height:526px;object-fit:cover;object-position:top;outline:1px solid #2A2F35;outline-offset:-1px}
.desk{width:841px}.mob{width:243px}
.cap{display:flex;justify-content:space-between;align-items:flex-end;margin-top:34px}
.name{font:400 54px/1 'Instrument Serif';letter-spacing:-.005em}
.desc{font:400 19px/1.4 'Plex Sans';color:#8D949C;margin-top:10px}
.r{text-align:right;font:400 15px/1.7 'Plex Mono'}
.url{display:flex;align-items:center;justify-content:flex-end;gap:10px}
.url i{width:9px;height:9px;background:#3CC48D;display:inline-block}
.meta{color:#8D949C}
</style>
<div class="board">
  <div class="screens"><img class="desk" src="${img(p.desktop)}"><img class="mob" src="${img(p.mobile)}"></div>
  <div class="cap">
    <div><div class="name">${p.name}</div><div class="desc">${p.desc}</div></div>
    <div class="r"><div class="url"><i></i>${p.url}</div><div class="meta">${p.meta}</div></div>
  </div>
</div>`;

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--force-color-profile=srgb'] });
const page = await browser.newPage();
await page.setViewport({ width: 1200, height: 900, deviceScaleFactor: 2 });
for (const p of PROJECTS) {
  await page.setContent(board(p), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const el = await page.$('.board');
  await el.screenshot({ path: path.join(OUT, p.out), type: 'webp', quality: 86, omitBackground: true });
  console.log(p.out, (fs.statSync(path.join(OUT, p.out)).size / 1024).toFixed(0), 'kB');
}
await browser.close();

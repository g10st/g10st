// Captures the screens used in the project boards, straight from the live sites.
// Needs Chrome or Chromium: set CHROME_PATH if it isn't at /usr/bin/google-chrome.
// Run: cd tools && npm install && npm run capture
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const CAP = path.resolve(here, 'captures');
fs.mkdirSync(CAP, { recursive: true });
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';

const DESKTOP = { width: 1440, height: 900, deviceScaleFactor: 2 };
const MOBILE = { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true };

// [output file, url, viewport, section to scroll to (null = top of page)]
const SHOTS = [
  ['advance-desktop-hero.png', 'https://advancecombat.com/', DESKTOP, null],
  ['advance-mobile-hero.png', 'https://advancecombat.com/', MOBILE, null],
  ['faisao-desktop-projeto.png', 'https://g10st.github.io/faisaobjj/', DESKTOP, '#projeto'],
  ['faisao-mobile-horarios.png', 'https://g10st.github.io/faisaobjj/', MOBILE, '#horarios'],
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--hide-scrollbars', '--force-color-profile=srgb'] });
for (const [file, url, viewport, selector] of SHOTS) {
  const page = await browser.newPage();
  await page.setViewport(viewport);
  // reduced motion: entrance animations settle immediately, so every capture shows the final state
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.goto(url, { waitUntil: 'networkidle0', timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  const y = selector ? await page.$eval(selector, (e) => e.getBoundingClientRect().top + scrollY) : 0;
  // walk down to the section so scroll-triggered reveals run on the way
  for (let yy = 0; yy <= y; yy += 300) { await page.evaluate((v) => window.scrollTo(0, v), yy); await sleep(60); }
  await page.evaluate((v) => window.scrollTo(0, v), y);
  await sleep(1200);
  await page.screenshot({ path: path.join(CAP, file) });
  console.log(file);
  await page.close();
}
await browser.close();

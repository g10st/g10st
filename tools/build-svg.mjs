// Builds every SVG in ../assets from code.
// All type is converted to vector outlines: GitHub serves README images without web fonts,
// so live <text> would fall back to whatever font the viewer has.
// Run: cd tools && npm install && npm run svg
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(here, '../assets');
fs.mkdirSync(OUT, { recursive: true });

// ---------------------------------------------------------------- fonts
const fontFile = (pkg, file) => path.join(here, 'node_modules/@fontsource', pkg, 'files', file);
const load = (f) => { const b = fs.readFileSync(f); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const F = {
  serif: load(fontFile('instrument-serif', 'instrument-serif-latin-400-normal.woff')),
  sans: load(fontFile('ibm-plex-sans', 'ibm-plex-sans-latin-400-normal.woff')),
  sansMd: load(fontFile('ibm-plex-sans', 'ibm-plex-sans-latin-500-normal.woff')),
  mono: load(fontFile('ibm-plex-mono', 'ibm-plex-mono-latin-400-normal.woff')),
};

// ---------------------------------------------------------------- tokens
const THEMES = {
  dark: { ink: '#E9ECEA', muted: '#8D949C', faint: '#7C838B', line: '#2A2F35', em: '#3CC48D' },
  light: { ink: '#16191C', muted: '#59616A', faint: '#737B84', line: '#D4D9DF', em: '#0B7A55' },
};
const PLATE = '#15181B';
const W = 1200;

// ---------------------------------------------------------------- text → outlines
function layout(font, str, size, tracking = 0) {
  const glyphs = font.stringToGlyphs(str);
  const k = size / font.unitsPerEm;
  let x = 0;
  const pos = [];
  glyphs.forEach((g, i) => {
    pos.push(x);
    x += g.advanceWidth * k;
    if (i < glyphs.length - 1) x += font.getKerningValue(g, glyphs[i + 1]) * k + tracking * size;
  });
  return { glyphs, pos, width: x };
}
const measure = (font, str, size, tracking = 0) => layout(font, str, size, tracking).width;

function text(str, { font = F.sans, size = 20, x = 0, y = 0, anchor = 'start', fill, tracking = 0, cls = '' }) {
  const { glyphs, pos, width } = layout(font, str, size, tracking);
  const x0 = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
  const d = glyphs.map((g, i) => g.getPath(x0 + pos[i], y, size).toPathData(1)).join('');
  return { svg: d ? `<path${cls ? ` class="${cls}"` : ''} fill="${fill}" d="${d}"/>` : '', width, x0 };
}
const t = (...a) => text(...a).svg;

// greedy word wrap against real glyph widths
function wrap(str, font, size, maxW) {
  const words = str.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (measure(font, next, size) > maxW && cur) { lines.push(cur); cur = w; } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const doc = (w, h, title, desc, body, style = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="t d">
<title id="t">${esc(title)}</title>
<desc id="d">${esc(desc)}</desc>${style ? `\n<style>${style}</style>` : ''}
${body}
</svg>
`;
const hline = (x1, x2, y, stroke) => `<path d="M${x1} ${y + 0.5}H${x2}" stroke="${stroke}" stroke-width="1"/>`;
const write = (name, svg) => { fs.writeFileSync(path.join(OUT, name), svg); console.log(`${name.padEnd(24)} ${(svg.length / 1024).toFixed(1)} kB`); };

// ---------------------------------------------------------------- content
const SECTIONS = [
  ['01', 'Selected work', 'Two live projects'],
  ['02', 'Learning log', 'Cybersecurity, from the ground up'],
  ['03', 'Toolkit', 'What I build with'],
  ['04', 'Contact', 'Say hello'],
];

// ---------------------------------------------------------------- hero (dark plate in both themes)
function hero() {
  const c = THEMES.dark;
  const H = 460, L = 56, R = W - 56;
  let b = `<rect width="${W}" height="${H}" rx="8" fill="${PLATE}"/>\n`;

  // man-page running head
  b += t('G10ST(1)', { font: F.mono, size: 15, x: L, y: 46, fill: c.faint });
  b += t('Porto, Portugal', { font: F.mono, size: 15, x: W / 2, y: 46, anchor: 'middle', fill: c.faint });
  b += t('G10ST(1)', { font: F.mono, size: 15, x: R, y: 46, anchor: 'end', fill: c.faint });
  b += hline(L, R, 70, c.line);

  // name + statement
  b += t('Marco Silva', { font: F.serif, size: 136, x: L - 4, y: 204, fill: c.ink, tracking: -0.01 });
  b += t('Web developer. I design and build websites,', { font: F.sans, size: 24, x: L, y: 256, fill: c.ink });
  b += t('lately for martial-arts academies.', { font: F.sans, size: 24, x: L, y: 290, fill: c.ink });
  b += t('Studying cybersecurity, one fundamental at a time.', { font: F.sans, size: 24, x: L, y: 324, fill: c.muted });

  // terminal: what's on the desk right now
  const TX = 772, lh = 38, y0 = 324 - 4 * 38, ms = 17;
  const prompt = (y, cmd) => { const p = text('~ $', { font: F.mono, size: ms, x: TX, y, fill: c.muted }); return p.svg + t(cmd, { font: F.mono, size: ms, x: TX + p.width + 10, y, fill: c.ink }); };
  b += prompt(y0, 'ls work');
  b += t('advance/      faisao-bjj/', { font: F.mono, size: ms, x: TX, y: y0 + lh, fill: c.ink });
  b += prompt(y0 + lh * 2, 'ls learning');
  b += t('networking/   linux/   web-security/', { font: F.mono, size: ms, x: TX, y: y0 + lh * 3, fill: c.muted });
  const p5 = text('~ $', { font: F.mono, size: ms, x: TX, y: y0 + lh * 4, fill: c.muted });
  b += p5.svg + `<rect class="cur" x="${(TX + p5.width + 10).toFixed(1)}" y="${y0 + lh * 4 - 13}" width="9" height="17" fill="${c.em}"/>`;

  // contents: the four numbered sections below
  b += hline(L, R, 372, c.line);
  const items = SECTIONS.map(([n, label]) => ({ n, label, w: measure(F.mono, n, 15) + 12 + measure(F.sans, label, 19) }));
  const gap = (R - L - items.reduce((s, i) => s + i.w, 0)) / (items.length - 1);
  let x = L;
  for (const it of items) {
    const n = text(it.n, { font: F.mono, size: 15, x, y: 420, fill: c.em });
    b += n.svg + t(it.label, { font: F.sans, size: 19, x: x + n.width + 12, y: 420, fill: c.ink });
    x += it.w + gap;
  }

  const style = '@keyframes blink{0%,49%{opacity:1}50%,100%{opacity:0}}.cur{animation:blink 1.1s infinite}@media (prefers-reduced-motion:reduce){.cur{animation:none}}';
  write('hero.svg', doc(W, H, 'Marco Silva, web developer in Porto',
    'Marco Silva. Web developer: I design and build websites, lately for martial-arts academies. Studying cybersecurity, one fundamental at a time. Work: advance, faisao-bjj. Learning: networking, linux, web security. Sections: 01 Selected work, 02 Learning log, 03 Toolkit, 04 Contact.', b, style));
}

// ---------------------------------------------------------------- section headers
function headers() {
  for (const [mode, c] of Object.entries(THEMES)) {
    for (const [n, title, note] of SECTIONS) {
      const H = 128;
      let b = hline(0, W, 18, c.line);
      b += t(n, { font: F.mono, size: 20, x: 0, y: 100, fill: c.em });
      b += t(title, { font: F.serif, size: 66, x: 62, y: 100, fill: c.ink, tracking: -0.005 });
      b += t(note, { font: F.sans, size: 20, x: W, y: 100, anchor: 'end', fill: c.muted });
      write(`section-${n}-${mode}.svg`, doc(W, H, `${n} ${title}`, `${n} ${title}. ${note}.`, b));
    }
  }
}

// ---------------------------------------------------------------- learning log
const LOG = [
  ['now', 'studying', 'Networking fundamentals', 'How data moves between machines: TCP/IP, DNS, HTTP and TLS, the layers under every site I build.'],
  ['now', 'studying', 'Linux', 'The command line, users and permissions, processes and services.'],
  ['now', 'studying', 'Security fundamentals', 'Threats, authentication, access control, and the common ways web apps get broken.'],
  ['now', 'applying', 'Securing my own work', 'In ADVANCE, access rules live in the database as row-level security policies, covered by automated tests.'],
  ['next', 'next', 'Hands-on labs', 'Practising in deliberately vulnerable lab environments, and writing up what I learn here.'],
];
function log() {
  for (const [mode, c] of Object.entries(THEMES)) {
    const rowH = 108, top = 8;
    let b = '';
    LOG.forEach(([state, status, topic, note], i) => {
      const y = top + i * rowH;
      b += hline(0, W, y, c.line);
      const base = y + 46;
      b += state === 'now'
        ? `<rect x="0" y="${base - 11}" width="10" height="10" fill="${c.em}"/>`
        : `<rect x="0.75" y="${base - 10.25}" width="8.5" height="8.5" fill="none" stroke="${c.muted}" stroke-width="1.5"/>`;
      b += t(status, { font: F.mono, size: 17, x: 24, y: base, fill: state === 'now' ? c.ink : c.muted });
      b += t(topic, { font: F.sansMd, size: 24, x: 176, y: base, fill: c.ink });
      wrap(note, F.sans, 20, 640).forEach((line, j) => { b += t(line, { font: F.sans, size: 20, x: 560, y: base + j * 29, fill: c.muted }); });
    });
    const H = top + LOG.length * rowH;
    b += hline(0, W, H - 1, c.line);
    write(`learning-log-${mode}.svg`, doc(W, H, 'Learning log',
      LOG.map(([, s, tp, n]) => `${s}: ${tp}. ${n}`).join(' '), b));
  }
}

// ---------------------------------------------------------------- toolkit
const TOOLS = [
  ['Build', ['HTML', 'CSS', 'JavaScript', 'TypeScript', 'React', 'Next.js', 'Tailwind CSS']],
  ['Data', ['Supabase', 'PostgreSQL', 'Row-level security']],
  ['Ship', ['Git', 'GitHub Actions', 'Vercel', 'GitHub Pages']],
  ['Studying', ['Networking', 'Linux', 'Web security']],
];
function toolkit() {
  for (const [mode, c] of Object.entries(THEMES)) {
    const rowH = 70, top = 8;
    let b = '';
    TOOLS.forEach(([label, items], i) => {
      const y = top + i * rowH, base = y + 44;
      b += hline(0, W, y, c.line);
      b += t(label, { font: F.sans, size: 20, x: 0, y: base, fill: c.muted });
      let x = 176;
      for (const it of items) {
        const r = text(it, { font: F.sans, size: 23, x, y: base, fill: label === 'Studying' ? c.muted : c.ink });
        b += r.svg; x += r.width + 34;
      }
    });
    const H = top + TOOLS.length * rowH;
    b += hline(0, W, H - 1, c.line);
    write(`toolkit-${mode}.svg`, doc(W, H, 'Toolkit', TOOLS.map(([l, it]) => `${l}: ${it.join(', ')}.`).join(' '), b));
  }
}

// ---------------------------------------------------------------- footer: the man-page last line
function footer() {
  for (const [mode, c] of Object.entries(THEMES)) {
    const H = 64;
    let b = hline(0, W, 12, c.line);
    b += t('Marco Silva', { font: F.mono, size: 15, x: 0, y: 48, fill: c.faint });
    b += t('Porto, 2026', { font: F.mono, size: 15, x: W / 2, y: 48, anchor: 'middle', fill: c.faint });
    b += t('G10ST(1)', { font: F.mono, size: 15, x: W, y: 48, anchor: 'end', fill: c.faint });
    write(`footer-${mode}.svg`, doc(W, H, 'Marco Silva, Porto, 2026', 'End of page: Marco Silva, Porto, 2026. G10ST(1).', b));
  }
}

hero(); headers(); log(); toolkit(); footer();

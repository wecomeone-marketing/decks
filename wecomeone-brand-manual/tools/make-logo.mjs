// Builds the Wecomeone logo SVGs (direction D1) with the letters as outlines.
// Run from the wecomeone-website folder: node ../decks/wecomeone-brand-manual/tools/make-logo.mjs
import fs from 'node:fs';
import path from 'node:path';
import { create } from '../../../wecomeone-website/node_modules/fontkitten/dist/index.js';

const FONTS = 'node_modules/@fontsource/plus-jakarta-sans/files/';
const OUT = path.resolve('../decks/wecomeone-brand-manual/logo');
const bold = create(fs.readFileSync(FONTS + 'plus-jakarta-sans-latin-700-normal.woff'));
const reg = create(fs.readFileSync(FONTS + 'plus-jakarta-sans-latin-400-normal.woff'));
const med = create(fs.readFileSync(FONTS + 'plus-jakarta-sans-latin-500-normal.woff'));
const EM = 1000;
const TEAL = '#00e8b0', INK = '#111111', WHITE = '#ffffff';

// set a run of text at size `size`, letter spacing `ls` (em), returns {d, width}
function run(font, text, x0, size, ls) {
  const s = size / font.unitsPerEm;
  let x = x0, d = '';
  for (const g of font.glyphsForString(text)) {
    const p = g.path.scale(s, -s).translate(x, 0);
    d += p.toSVG();
    x += g.advanceWidth * s + ls * size;
  }
  return { d, end: x };
}

// the website marker (200 x 16 box), placed under a span of width w starting at x
function marker(x, w, color) {
  const asc = bold.ascent / bold.unitsPerEm, desc = -bold.descent / bold.unitsPerEm;
  const boxBottom = (1 - (asc + desc)) / 2 * EM + desc * EM; // below baseline
  const bottom = boxBottom + 0.2 * EM, h = 0.32 * EM, top = bottom - h;
  const left = x - 0.03 * w, width = 1.06 * w;
  const sx = width / 200, sy = h / 16;
  return { top, bottom: bottom + 3.2 * sy, svg:
    `<g transform="translate(${left.toFixed(2)} ${top.toFixed(2)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)})" fill="none" stroke="${color}" stroke-linecap="round">` +
    `<path stroke-width="3.2" d="M3 10.5 C 38 6.5, 82 12.5, 120 8.2 S 178 6.8, 197 9.4"/>` +
    `<path stroke-width="2" opacity="0.75" d="M14 13.4 C 62 10.6, 128 14.2, 186 11.6"/></g>` };
}

function wordmark({ text = INK, we = text, line = TEAL, descriptor = null, sub = '#55524d' }) {
  const LS = -0.045;
  const a = run(bold, 'we', 0, EM, LS);
  const b = run(reg, 'comeone', a.end, EM, LS);
  const weWidth = a.end; // inline-block span width includes trailing letter spacing
  const m = marker(0, weWidth, line);
  const xH = bold.xHeight / bold.unitsPerEm * EM;
  let minY = -xH - 30;
  let maxY = m.bottom, maxX = b.end - LS * EM, minX = Math.min(0, -0.03 * weWidth) - 10;
  let body = `<path fill="${we}" d="${a.d}"/><path fill="${text}" d="${b.d}"/>${m.svg}`;
  if (descriptor) {
    const size = EM * 13 / 64, y = maxY + EM * 0.26 + size * 0.72;
    const t = run(med, descriptor.toUpperCase(), 0, size, 0.32);
    body += `<path fill="${sub}" d="${t.d}" transform="translate(0 ${y.toFixed(1)})"/>`;
    maxY = y + 20; maxX = Math.max(maxX, t.end - 0.32 * size);
  }
  const pad = 20;
  const vb = [minX - pad, minY - pad, maxX - minX + 2 * pad, maxY - minY + 2 * pad].map(n => n.toFixed(1));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}" width="${(vb[2] / 2).toFixed(0)}" height="${(vb[3] / 2).toFixed(0)}"><title>Wecomeone</title>${body}</svg>\n`;
}

function icon({ bg = INK, text = WHITE, line = TEAL, radius = 0.235, transparent = false }) {
  const LS = -0.045, S = 1000, size = 440;
  const a = run(bold, 'we', 0, size, LS);
  const w = a.end - LS * size;
  const x0 = (S - w) / 2;
  const g = run(bold, 'we', x0, size, LS);
  // marker in icon units
  const asc = bold.ascent / bold.unitsPerEm, desc = -bold.descent / bold.unitsPerEm;
  const boxBottom = ((1 - (asc + desc)) / 2 + desc) * size;
  const bottom = boxBottom + 0.2 * size, h = 0.32 * size, top = bottom - h;
  const width = 1.06 * a.end, left = x0 - 0.03 * a.end, sx = width / 200, sy = h / 16;
  const xH = bold.xHeight / bold.unitsPerEm * size;
  const groupH = xH + bottom; // from x-height top to marker bottom
  const base = (S - groupH) / 2 + xH; // baseline y so the group is centred
  const rect = transparent ? '' : `<rect width="${S}" height="${S}" rx="${S * radius}" fill="${bg}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="512" height="512"><title>Wecomeone</title>${rect}` +
    `<g transform="translate(0 ${base.toFixed(1)})"><path fill="${text}" d="${g.d}"/>` +
    `<g transform="translate(${left.toFixed(2)} ${top.toFixed(2)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)})" fill="none" stroke="${line}" stroke-linecap="round">` +
    `<path stroke-width="4" d="M3 10.5 C 38 6.5, 82 12.5, 120 8.2 S 178 6.8, 197 9.4"/><path stroke-width="2.6" opacity="0.75" d="M14 13.4 C 62 10.6, 128 14.2, 186 11.6"/></g></g></svg>\n`;
}

const files = {
  'wecomeone-logo-primary.svg': wordmark({}),
  'wecomeone-logo-reversed.svg': wordmark({ text: WHITE }),
  'wecomeone-logo-black.svg': wordmark({ text: INK, line: INK }),
  'wecomeone-logo-white.svg': wordmark({ text: WHITE, line: WHITE }),
  'wecomeone-logo-descriptor-primary.svg': wordmark({ descriptor: 'marketing and comms' }),
  'wecomeone-logo-descriptor-reversed.svg': wordmark({ text: WHITE, descriptor: 'marketing and comms', sub: '#bdbab4' }),
  'wecomeone-icon-dark.svg': icon({}),
  'wecomeone-icon-teal.svg': icon({ bg: TEAL, text: INK, line: INK }),
  'wecomeone-icon-light.svg': icon({ bg: '#f7f5f2', text: INK }),
  'wecomeone-symbol-primary.svg': icon({ text: INK, transparent: true }),
};
for (const [f, svg] of Object.entries(files)) fs.writeFileSync(path.join(OUT, f), svg);
console.log(Object.keys(files).join('\n'));

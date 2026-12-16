// Builds the Wecomeone logo (direction D1) as SVG and EPS, with the letters as outlines.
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
// print values for each colour (C M Y K, 0 to 1), as listed in the brand manual
const CMYK = {
  '#00e8b0': [0.65, 0, 0.45, 0], '#111111': [0, 0, 0, 1], '#ffffff': [0, 0, 0, 0],
  '#55524d': [0, 0.04, 0.09, 0.67], '#bdbab4': [0, 0.02, 0.05, 0.26], '#f7f5f2': [0.02, 0.02, 0.04, 0],
};
const LINE1 = 'M3 10.5 C 38 6.5, 82 12.5, 120 8.2 S 178 6.8, 197 9.4';
const LINE2 = 'M14 13.4 C 62 10.6, 128 14.2, 186 11.6';

function run(font, text, x0, size, ls) {
  const s = size / font.unitsPerEm;
  let x = x0, d = '';
  for (const g of font.glyphsForString(text)) {
    d += g.path.scale(s, -s).translate(x, 0).toSVG();
    x += g.advanceWidth * s + ls * size;
  }
  return { d, end: x };
}

// marker under a span (x, width w) of text set at `size`, baseline at y = 0
function marker(x, w, size, color, widths = [3.2, 2]) {
  const asc = bold.ascent / bold.unitsPerEm, desc = -bold.descent / bold.unitsPerEm;
  const boxBottom = ((1 - (asc + desc)) / 2 + desc) * size;
  const bottom = boxBottom + 0.2 * size, h = 0.32 * size, top = bottom - h;
  const sx = 1.06 * w / 200, sy = h / 16;
  return { bottom: bottom + widths[0] * sy, op: { type: 'stroke', tx: x - 0.03 * w, ty: top, sx, sy, color,
    paths: [{ w: widths[0], d: LINE1, opacity: 1 }, { w: widths[1], d: LINE2, opacity: 0.75 }] } };
}

function wordmark({ text = INK, line = TEAL, descriptor = null, sub = null }) {
  // 2026-12-15: "we" bold, "come" regular, "one" bold, marker line under "one"
  const LS = -0.045;
  const a = run(bold, 'we', 0, EM, LS);
  const b = run(reg, 'come', a.end, EM, LS);
  const c = run(bold, 'one', b.end, EM, LS);
  const m = marker(b.end, c.end - b.end, EM, line);
  const xH = bold.xHeight / bold.unitsPerEm * EM;
  const ops = [{ type: 'fill', d: a.d, color: text }, { type: 'fill', d: b.d, color: text }, { type: 'fill', d: c.d, color: text }, m.op];
  const right = c.end - LS * EM;
  let minY = -xH - 30, maxY = m.bottom, maxX = Math.max(right, b.end + 1.03 * (c.end - b.end)) + 10, minX = -10;
  if (descriptor) {
    // Plus Jakarta Sans Regular, on the left under "wecome". Corrected 2026-12-16 from Andreas's guide lines:
    // the descriptor sits close under the wordmark (capitals from 0.23 to 0.60 of the x-height below the baseline)
    // and the marker line fills exactly the same band, so its top and bottom line up with the capitals.
    // Starts 3% in, width 0.64 of the wordmark.
    const D = descriptor.toUpperCase(), width = 0.64 * right, left = 0.03 * right;
    const capR = reg.capHeight / reg.unitsPerEm;
    const capTop = 0.23 * xH, y = 0.60 * xH;
    const size = (y - capTop) / capR;
    const plain = run(reg, D, 0, size, 0).end;
    const LSD = (width - plain) / ((D.length - 1) * size);
    const t = run(reg, D, left, size, LSD);
    ops.push({ type: 'fill', d: t.d, color: sub ?? text, ty: y });
    // The drawn line (with its stroke) covers about 5.5 to 14.4 of its 16 unit box: fit that to the capital band.
    const sy = (y - capTop) / (14.4 - 5.5);
    m.op.sy = sy;
    m.op.ty = capTop - 5.5 * sy;
    maxY = Math.max(maxY, y + 10, m.op.ty + 16 * sy);
  }
  const pad = 20;
  return { vb: [minX - pad, minY - pad, maxX - minX + 2 * pad, maxY - minY + 2 * pad], ops };
}

function icon({ bg = INK, text = WHITE, line = TEAL, radius = 0.235, transparent = false }) {
  // "one" in bold with the marker line, same visual width as the earlier "we" icon
  const LS = -0.045, S = 1000;
  const we = run(bold, 'we', 0, 440, LS).end, one1 = run(bold, 'one', 0, 1, LS).end;
  const size = Math.min(440, 1.08 * we / one1);
  const a = run(bold, 'one', 0, size, LS);
  const x0 = (S - (a.end - LS * size)) / 2;
  const g = run(bold, 'one', x0, size, LS);
  const m = marker(x0, a.end, size, line, [4, 2.6]);
  const xH = bold.xHeight / bold.unitsPerEm * size;
  const base = (S - (xH + m.bottom)) / 2 + xH;
  const ops = [];
  if (!transparent) ops.push({ type: 'rrect', w: S, h: S, r: S * radius, color: bg });
  ops.push({ type: 'fill', d: g.d, color: text, ty: base });
  ops.push({ ...m.op, ty: m.op.ty + base });
  return { vb: [0, 0, S, S], ops, icon: true };
}

const f2 = (n) => +n.toFixed(2);

function toSVG({ vb, ops, icon }) {
  const [w, h] = icon ? [512, 512] : [vb[2] / 2, vb[3] / 2];
  let body = '';
  for (const o of ops) {
    if (o.type === 'rrect') body += `<rect width="${o.w}" height="${o.h}" rx="${o.r}" fill="${o.color}"/>`;
    if (o.type === 'fill') body += `<path fill="${o.color}"${o.ty ? ` transform="translate(0 ${f2(o.ty)})"` : ''} d="${o.d}"/>`;
    if (o.type === 'stroke') body += `<g transform="translate(${f2(o.tx)} ${f2(o.ty)}) scale(${o.sx.toFixed(4)} ${o.sy.toFixed(4)})" fill="none" stroke="${o.color}" stroke-linecap="round">` +
      o.paths.map(p => `<path stroke-width="${p.w}"${p.opacity < 1 ? ` opacity="${p.opacity}"` : ''} d="${p.d}"/>`).join('') + '</g>';
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.map(f2).join(' ')}" width="${Math.round(w)}" height="${Math.round(h)}"><title>Wecomeone</title>${body}</svg>\n`;
}

// SVG path data (M L C Q S Z, absolute) to PostScript
function psPath(d) {
  const tk = d.match(/[MLCQSZ]|-?\d*\.?\d+(?:e-?\d+)?/gi);
  let i = 0, cmd = '', cx = 0, cy = 0, lc = null, out = [];
  const n = () => parseFloat(tk[i++]);
  while (i < tk.length) {
    if (/[A-Z]/i.test(tk[i])) cmd = tk[i++].toUpperCase();
    if (cmd === 'Z') { out.push('closepath'); lc = null; continue; }
    if (cmd === 'M') { cx = n(); cy = n(); out.push(`${f2(cx)} ${f2(cy)} moveto`); cmd = 'L'; lc = null; }
    else if (cmd === 'L') { cx = n(); cy = n(); out.push(`${f2(cx)} ${f2(cy)} lineto`); lc = null; }
    else if (cmd === 'C') { const p = [n(), n(), n(), n(), n(), n()]; out.push(`${p.map(f2).join(' ')} curveto`); lc = [p[2], p[3]]; cx = p[4]; cy = p[5]; }
    else if (cmd === 'S') { const r = lc ? [2 * cx - lc[0], 2 * cy - lc[1]] : [cx, cy]; const p = [n(), n(), n(), n()];
      out.push(`${f2(r[0])} ${f2(r[1])} ${p.map(f2).join(' ')} curveto`); lc = [p[0], p[1]]; cx = p[2]; cy = p[3]; }
    else if (cmd === 'Q') { const [qx, qy, x, y] = [n(), n(), n(), n()];
      out.push(`${f2(cx + 2 / 3 * (qx - cx))} ${f2(cy + 2 / 3 * (qy - cy))} ${f2(x + 2 / 3 * (qx - x))} ${f2(y + 2 / 3 * (qy - y))} ${f2(x)} ${f2(y)} curveto`); cx = x; cy = y; lc = null; }
  }
  return out.join('\n');
}

function toEPS({ vb, ops, icon }) {
  const widthPt = icon ? 288 : 500, k = widthPt / vb[2], hPt = vb[3] * k;
  const col = (c, opacity = 1) => { const v = CMYK[c]; const t = c === WHITE ? 1 : opacity; return v.map(x => f2(x * t)).join(' ') + ' setcmykcolor'; };
  let ps = `%!PS-Adobe-3.0 EPSF-3.0\n%%BoundingBox: 0 0 ${Math.ceil(widthPt)} ${Math.ceil(hPt)}\n%%Title: Wecomeone\n%%Creator: Wecomeone brand manual\n%%EndComments\n` +
    `gsave\n0 ${f2(hPt)} translate ${k.toFixed(6)} ${(-k).toFixed(6)} scale ${f2(-vb[0])} ${f2(-vb[1])} translate\n`;
  for (const o of ops) {
    if (o.type === 'rrect') { const { w, h, r } = o;
      ps += `${col(o.color)} newpath ${r} 0 moveto ${w} 0 ${w} ${h} ${r} arct ${w} ${h} 0 ${h} ${r} arct 0 ${h} 0 0 ${r} arct 0 0 ${w} 0 ${r} arct closepath fill\n`; }
    if (o.type === 'fill') ps += `gsave 0 ${f2(o.ty || 0)} translate ${col(o.color)} newpath\n${psPath(o.d)}\nfill grestore\n`;
    if (o.type === 'stroke') for (const p of o.paths)
      ps += `gsave ${f2(o.tx)} ${f2(o.ty)} translate ${o.sx.toFixed(4)} ${o.sy.toFixed(4)} scale ${col(o.color, p.opacity)} ${p.w} setlinewidth 1 setlinecap newpath\n${psPath(p.d)}\nstroke grestore\n`;
  }
  return ps + 'grestore\nshowpage\n%%EOF\n';
}

const files = {
  'wecomeone-logo-primary': wordmark({}),
  'wecomeone-logo-reversed': wordmark({ text: WHITE }),
  'wecomeone-logo-black': wordmark({ text: INK, line: INK }),
  'wecomeone-logo-white': wordmark({ text: WHITE, line: WHITE }),
  'wecomeone-logo-descriptor-primary': wordmark({ descriptor: 'your marketing partner' }),
  'wecomeone-logo-descriptor-reversed': wordmark({ text: WHITE, descriptor: 'your marketing partner' }),
  'wecomeone-icon-dark': icon({}),
  'wecomeone-icon-teal': icon({ bg: TEAL, text: INK, line: INK }),
  'wecomeone-icon-light': icon({ bg: '#f7f5f2', text: INK }),
  'wecomeone-symbol-primary': icon({ text: INK, transparent: true }),
};
const epsDir = process.argv.includes('--eps') ? path.resolve(process.argv[process.argv.indexOf('--eps') + 1]) : null;
for (const [f, art] of Object.entries(files)) {
  fs.writeFileSync(path.join(OUT, f + '.svg'), toSVG(art));
  if (epsDir) fs.writeFileSync(path.join(epsDir, f + '.eps'), toEPS(art));
}
console.log(Object.keys(files).join('\n'));

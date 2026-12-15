// Exports the final logo files (SVG, PNG, JPG, PDF, EPS, favicon) and the print-ready business card PDF.
// Run from the wecomeone-website folder (it has sharp):
//   node ../decks/wecomeone-brand-manual/tools/export.mjs <output folder>
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const sharp = createRequire(path.resolve('package.json'))('sharp');

const ROOT = path.resolve('../decks/wecomeone-brand-manual');
const LOGO = path.join(ROOT, 'logo');
const OUT = path.resolve(process.argv[2]);
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const TMP = path.join(OUT, '_tmp');
const dirs = ['SVG', 'PNG', 'JPG', 'PDF', 'EPS', 'Favicon', 'Print'];
fs.rmSync(OUT, { recursive: true, force: true });
for (const d of [...dirs, '_tmp']) fs.mkdirSync(path.join(OUT, d), { recursive: true });

// SVG + EPS
execFileSync('node', [path.join(ROOT, 'tools/make-logo.mjs'), '--eps', path.join(OUT, 'EPS')], { stdio: 'ignore' });
const names = fs.readdirSync(LOGO).filter(f => f.endsWith('.svg')).map(f => f.replace('.svg', ''));
for (const n of names) fs.copyFileSync(path.join(LOGO, n + '.svg'), path.join(OUT, 'SVG', n + '.svg'));

const isIcon = (n) => n.includes('icon') || n.includes('symbol');
const darkArt = (n) => n.includes('reversed') || n.includes('white');

function pdf(htmlFile, pdfFile) {
  execFileSync(EDGE, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--virtual-time-budget=4000',
    '--allow-file-access-from-files', `--print-to-pdf=${pdfFile}`, 'file:///' + htmlFile.replace(/\\/g, '/')], { stdio: 'ignore' });
}

for (const n of names) {
  const svg = fs.readFileSync(path.join(LOGO, n + '.svg'));
  const [, , vw, vh] = svg.toString().match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
  // PNG, transparent
  const widths = isIcon(n) ? [180, 512, 1024] : [600, 1200, 2400, 4800];
  for (const w of widths) await sharp(svg, { density: 72 * (w / (isIcon(n) ? 512 : vw / 2)) }).resize({ width: w }).png().toFile(path.join(OUT, 'PNG', `${n}-${w}px.png`));
  // JPG, on white or black
  const bg = darkArt(n) ? '#111111' : '#ffffff';
  const jw = isIcon(n) ? 1024 : 2400;
  await sharp(svg, { density: 72 * (jw / (isIcon(n) ? 512 : vw / 2)) }).resize({ width: jw }).flatten({ background: bg }).jpeg({ quality: 92 }).toFile(path.join(OUT, 'JPG', `${n}.jpg`));
  // PDF, vector
  const wmm = isIcon(n) ? 100 : 200, hmm = +(wmm * vh / vw).toFixed(2);
  const html = path.join(TMP, n + '.html');
  fs.writeFileSync(html, `<!doctype html><style>@page{size:${wmm}mm ${hmm}mm;margin:0}html,body{margin:0}svg{display:block;width:${wmm}mm;height:${hmm}mm}</style>${svg.toString().replace(/width="\d+" height="\d+"/, '')}`);
  pdf(html, path.join(OUT, 'PDF', n + '.pdf'));
}

// Favicon: .ico with 16, 32, 48 px, plus PNG sizes for phones
const icoSizes = [16, 32, 48];
const icoPngs = await Promise.all(icoSizes.map(s => sharp(path.join(LOGO, 'wecomeone-icon-dark.svg'), { density: 72 * s / 512 * 4 }).resize(s, s).png().toBuffer()));
const head = Buffer.alloc(6 + 16 * icoPngs.length); head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(icoPngs.length, 4);
let off = head.length;
icoPngs.forEach((b, i) => { const e = 6 + 16 * i, s = icoSizes[i];
  head.writeUInt8(s, e); head.writeUInt8(s, e + 1); head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6); head.writeUInt32LE(b.length, e + 8); head.writeUInt32LE(off, e + 12); off += b.length; });
fs.writeFileSync(path.join(OUT, 'Favicon', 'favicon.ico'), Buffer.concat([head, ...icoPngs]));
for (const [s, f] of [[32, 'favicon-32.png'], [180, 'apple-touch-icon.png'], [192, 'icon-192.png'], [512, 'icon-512.png']])
  await sharp(path.join(LOGO, 'wecomeone-icon-dark.svg'), { density: 72 * s / 512 * 2 }).resize(s, s).png().toFile(path.join(OUT, 'Favicon', f));
fs.copyFileSync(path.join(LOGO, 'wecomeone-icon-dark.svg'), path.join(OUT, 'Favicon', 'favicon.svg'));

// Business cards: print-ready PDF, 85 x 55 mm, 3 mm bleed, crop marks
const card = fs.readFileSync(path.join(ROOT, 'tools/business-card.html'), 'utf8').replaceAll('{{LOGO}}', 'file:///' + LOGO.replace(/\\/g, '/'));
const cardHtml = path.join(TMP, 'business-card.html');
fs.writeFileSync(cardHtml, card);
pdf(cardHtml, path.join(OUT, 'Print', 'wecomeone-business-card-85x55-3mm-bleed.pdf'));

// Letterhead: print-ready A4 PDF
const lh = fs.readFileSync(path.join(ROOT, 'tools/letterhead.html'), 'utf8').replaceAll('{{LOGO}}', 'file:///' + LOGO.replace(/\\/g, '/'));
const lhHtml = path.join(TMP, 'letterhead.html');
fs.writeFileSync(lhHtml, lh);
pdf(lhHtml, path.join(OUT, 'Print', 'wecomeone-letterhead-a4.pdf'));

fs.rmSync(TMP, { recursive: true, force: true });
console.log('done:', OUT);

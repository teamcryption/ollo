// Draws the picture a shared link shows: apps/web/public/share.png, 1200 x 630.
//   pnpm --filter @library/web data && pnpm --filter @library/web build && node tools/share/make.mjs
// Every drawing on it is ollo's own: the logo from the built landing page, figures from public/data.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WEB = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../apps/web');
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const all = JSON.parse(fs.readFileSync(path.join(WEB, 'public/data/illustrations.json'), 'utf8'));
const pick = (n, ink, bg) => {
  const it = (Array.isArray(all) ? all : all.items).find((i) => i.n === n);
  return it.types.stroke.replace(/<rect[^>]*\/>/, '').replaceAll('{{ink}}', ink).replaceAll('{{background}}', bg).replace(/stroke-opacity="0\.\d+"/g, 'stroke-opacity=".85"');
};
const logo = /<a[^>]*class="[^"]*logo-link[^"]*"[^>]*>\s*(<svg[\s\S]*?<\/svg>)/.exec(fs.readFileSync(path.join(WEB, 'out/index.html'), 'utf8'))[1];
const B = '#3a57ff';
const tiles = [
  ['batterybank', '#141416', '#ffffff'],
  ['blockcart', '#ffffff', B],
  ['bankvault2', B, '#eef1ff'],
  ['abacus', '#141416', '#ffffff'],
];
const html = `<!doctype html><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@700&family=Figtree:wght@500&display=block" rel="stylesheet">
<style>
*{margin:0;box-sizing:border-box}:root{--color-text-primary:#0a0a0b}
body{width:1200px;height:630px;overflow:hidden;background:radial-gradient(circle,#c9c9ce 1px,transparent 1.4px) 0 0/28px 28px #f4f4f5;display:flex;align-items:center;gap:40px;padding:0 48px 0 72px}
.l{width:520px;flex-shrink:0}.l>svg{width:210px;height:auto;display:block;margin-bottom:36px}
h1{font:700 62px/66px 'Bricolage Grotesque';letter-spacing:-2px;color:#0a0a0b}
p{margin-top:22px;font:500 26px/36px Figtree;color:#4c4c52}
.g{flex:1;display:grid;grid-template-columns:1fr 1fr;gap:18px}
.g div{height:255px;border-radius:28px;border:1px solid #e1e1e5;display:grid;place-items:center;overflow:hidden}
.g svg{width:250px;height:200px}
</style>
<div class="l">${logo}<h1>Icons and isometric illustrations</h1><p>Hand-drawn, still or animated.<br>Copy the SVG in one click.</p></div>
<div class="g">${tiles.map(([n, ink, bg]) => `<div style="background:${bg}">${pick(n, ink, bg)}</div>`).join('')}</div>`;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ollo-share-'));
fs.writeFileSync(path.join(dir, 'p.html'), html);
const out = path.join(WEB, 'public/share.png');
spawnSync(CHROME, ['--headless=new', `--user-data-dir=${dir}/c`, '--window-size=1200,630', '--hide-scrollbars', '--virtual-time-budget=6000', `--screenshot=${out}`, pathToFileURL(path.join(dir, 'p.html')).href], { stdio: 'ignore' });
fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
console.log(out, fs.statSync(out).size);

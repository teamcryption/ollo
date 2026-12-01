// Local stand-in for the ollo API Worker (docs/backend/ARCHITECTURE.md), served from the static
// files scripts/build-data.mjs wrote to public/data. For testing the site without the real API:
//
//   node apps/web/scripts/mock-api.mjs            # http://localhost:8787
//   NEXT_PUBLIC_OLLO_API=http://localhost:8787 npx next dev -p 3110   (in apps/web)
//
// No dependencies. PORT and DATA_DIR override the defaults. Responses are gzipped when asked, so
// the browser's transfer sizes are close to the real (brotli) API's.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.resolve(process.env.DATA_DIR ?? path.join(web, 'public/data'));
const PORT = +(process.env.PORT ?? 8787);
const read = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));

console.log(`mock-api: reading ${DATA} ...`);
const index = read('index.json');
const motion = read('motion.json');
const illustrations = read('illustrations.json');
const hairline = read('hairline.json');
const version = `mock-${fs.statSync(path.join(DATA, 'index.json')).mtimeMs | 0}`;

// Slim index: today's shape minus `k` per icon and `chunks`, plus version and latestCount.
const byName = new Map(index.icons.map((i) => [i.n, i]));
const slim = {
  ...index,
  icons: index.icons.map(({ k, ...rest }) => rest),
  version,
  latestCount: index.icons.filter((i) => i.b === index.latest).length,
};
delete slim.chunks;
const illMeta = illustrations.map(({ types, ...rest }) => rest);
const illByName = new Map(illustrations.map((i) => [i.n, i]));

// Chunk files, loaded on first use.
const chunks = new Map();
const chunk = (kind, k) => {
  const key = kind + k;
  if (!chunks.has(key)) chunks.set(key, read(`icons/${key}.json`));
  return chunks.get(key);
};

// Exactly decode() in apps/web/lib/data.ts.
const SVG_OPEN = '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">';
function decode(name, style) {
  const i = byName.get(name);
  if (!i) return undefined;
  const attrs = index.attrs;
  if (style === 'fill') {
    const v = chunk('f', i.k)[name];
    if (v == null) return undefined;
    if (typeof v === 'string') return v;
    return SVG_OPEN + v.map(([d, a]) => `<path d="${d}"${attrs[a]}/>`).join('') + '</svg>';
  }
  const rec = chunk('o', i.k)[name];
  if (!rec) return undefined;
  if (rec.x?.[style]) return rec.x[style];
  const list = rec.s?.[style];
  if (!list) return undefined;
  return SVG_OPEN + list.map(([p, a]) => `<path d="${typeof p === 'number' ? rec.d[p] : p}"${attrs[a]}/>`).join('') + '</svg>';
}
/** A JavaScript (not JSON) response body. */
class Js {
  constructor(code) {
    this.code = code;
  }
}
const STYLES = ['light', 'regular', 'bold', 'duotone', 'fill'];

function names(url, max) {
  const list = (url.searchParams.get('names') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!list.length) throw [400, 'names is required'];
  if (list.length > max) throw [400, `at most ${max} names`];
  return [...new Set(list)];
}

function route(url) {
  const p = url.pathname;
  if (p === '/v1/version') return { version, counts: { icons: index.icons.length, illustrations: illustrations.length, figures: Object.keys(hairline.figures).length, latestCount: slim.latestCount }, updated_at: new Date().toISOString() };
  if (p === '/v1/index') return slim;
  if (p === '/v1/motion') return motion;
  if (p === '/v1/categories') return index.categories.map(({ id, title, count }) => ({ id, title, count }));
  if (p === '/v1/icons/svg') {
    const style = url.searchParams.get('style') ?? 'regular';
    if (!STYLES.includes(style)) throw [400, 'unknown style'];
    const out = {};
    for (const n of names(url, 200)) {
      const svg = decode(n, style);
      if (svg) out[n] = svg;
    }
    return out;
  }
  const one = p.match(/^\/v1\/icons\/([^/]+)$/);
  if (one) {
    const n = decodeURIComponent(one[1]), i = byName.get(n);
    if (!i) throw [404, 'not found'];
    return { n, t: i.t, c: i.c, g: i.g, m: i.m, b: i.b, motion: i.mi === undefined ? null : motion[i.mi], svg: Object.fromEntries(STYLES.map((s) => [s, decode(n, s) ?? null])) };
  }
  if (p === '/v1/illustrations') return illMeta;
  if (p === '/v1/illustrations/templates') {
    const out = {};
    for (const n of names(url, 100)) {
      const it = illByName.get(n);
      if (it) out[n] = it.types;
    }
    return out;
  }
  if (p === '/v1/hairline/kernel') return new Js(hairline.kernel);
  if (p === '/v1/hairline/figures') {
    const out = {};
    for (const n of names(url, 100)) if (hairline.figures[n]) out[n] = hairline.figures[n].code;
    return out;
  }
  throw [404, 'not found'];
}

const stats = { requests: 0, bytes: 0 };
http
  .createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', '*');
    res.setHeader('Timing-Allow-Origin', '*');
    if (req.method === 'OPTIONS') return res.writeHead(204).end();
    const url = new URL(req.url, `http://localhost:${PORT}`);
    let status = 200, body, type = 'application/json; charset=utf-8';
    try {
      const out = route(url);
      if (out instanceof Js) {
        body = out.code;
        type = 'application/javascript; charset=utf-8';
      } else body = JSON.stringify(out);
    } catch (e) {
      if (!Array.isArray(e)) console.error(e);
      [status, body] = Array.isArray(e) ? [e[0], JSON.stringify({ error: e[1] })] : [500, JSON.stringify({ error: String(e) })];
    }
    let buf = Buffer.from(body);
    const raw = buf.length;
    res.setHeader('Content-Type', type);
    res.setHeader('Cache-Control', status === 200 ? 'public, max-age=300' : 'no-store');
    if (/\bgzip\b/.test(req.headers['accept-encoding'] ?? '') && buf.length > 512) {
      buf = zlib.gzipSync(buf, { level: 6 });
      res.setHeader('Content-Encoding', 'gzip');
    }
    stats.requests++;
    stats.bytes += buf.length;
    console.log(`${status} ${url.pathname}${url.search.length > 80 ? url.search.slice(0, 80) + '…' : url.search} ${raw}B raw, ${buf.length}B sent (total ${stats.requests} req, ${(stats.bytes / 1024).toFixed(0)} KB)`);
    res.writeHead(status).end(buf);
  })
  .listen(PORT, () => console.log(`mock-api: http://localhost:${PORT} (version ${version})`));

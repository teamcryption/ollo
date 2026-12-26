// What search engines read besides the pages themselves:
//   /sitemap.xml            index of the files below
//   /sitemaps/pages.xml     main pages and category pages
//   /sitemaps/icons-<k>.xml, /sitemaps/illustrations.xml   one URL (with its picture) per asset
//   /img/icons/<name>.png, /img/illustrations/<name>.png   still pictures for image search:
//     the free Regular icon, and the illustration's Stroke drawing at the size the site already
//     shows to everyone as a preview.
import { png, rasterReady } from '../../api/src/raster';
import { MIN_CATEGORY, SITE_URL } from '../lib/seo';
import type { AssetsEnv } from './assets';

const PER_FILE = 20_000;
const NAME = /^[a-z0-9-]{1,80}$/;

export const isSeoPath = (path: string) => path === '/sitemap.xml' || path.startsWith('/sitemaps/') || path.startsWith('/img/');

export async function handleSeo(req: Request, env: AssetsEnv, ctx: ExecutionContext, iconSvg: (name: string) => Promise<string | null>): Promise<Response> {
  const url = new URL(req.url);
  // built once, then kept at the edge: a sitemap file reads thousands of rows
  const key = new Request(url.origin + url.pathname);
  const cache = (caches as unknown as { default: Cache }).default;
  const hit = await cache.match(key);
  if (hit) return hit;
  const res = url.pathname.startsWith('/img/') ? await image(url.pathname, env, iconSvg) : await sitemap(url.pathname, env);
  if (!res) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}

/* ------------------------------------------------------------------ sitemaps */

const xml = (body: string) =>
  new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${body}`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=21600' },
  });
const urlset = (urls: string[]) =>
  xml(
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`,
  );
const entry = (path: string, image?: string) =>
  `<url><loc>${SITE_URL}${path}</loc>${image ? `<image:image><image:loc>${SITE_URL}${image}</image:loc></image:image>` : ''}</url>`;

async function sitemap(path: string, env: AssetsEnv): Promise<Response | null> {
  const db = env.OLLO_DB;
  if (path === '/sitemap.xml') {
    const total = (await db.prepare('SELECT count(*) AS k FROM icons').first<{ k: number }>())?.k ?? 0;
    const files = ['pages', 'illustrations', ...Array.from({ length: Math.ceil(total / PER_FILE) }, (_, i) => `icons-${i + 1}`)];
    return xml(
      `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${files.map((f) => `<sitemap><loc>${SITE_URL}/sitemaps/${f}.xml</loc></sitemap>`).join('\n')}\n</sitemapindex>\n`,
    );
  }
  if (path === '/sitemaps/pages.xml') {
    const [icons, ills] = await db.batch<{ id: string }>([
      db.prepare('SELECT id FROM categories WHERE count >= ? ORDER BY ord').bind(MIN_CATEGORY),
      db.prepare('SELECT c AS id FROM illustrations GROUP BY c HAVING count(*) >= ? ORDER BY count(*) DESC').bind(MIN_CATEGORY),
    ]);
    return urlset([
      ...['/', '/icons', '/icons/animated', '/illustrations', '/illustrations/animated', '/pricing', '/licence', '/refunds', '/terms', '/privacy'].map((p) => entry(p)),
      ...icons.results.map((c) => entry(`/icons/category/${c.id}`)),
      ...ills.results.map((c) => entry(`/illustrations/category/${c.id}`)),
    ]);
  }
  if (path === '/sitemaps/illustrations.xml') {
    const { results } = await db.prepare('SELECT n FROM illustrations ORDER BY ord').all<{ n: string }>();
    return urlset(results.map(({ n }) => entry(`/illustrations/${n}`, `/img/illustrations/${n}.png`)));
  }
  const k = Number(/^\/sitemaps\/icons-(\d{1,3})\.xml$/.exec(path)?.[1] ?? 0);
  if (!k) return null;
  const { results } = await db
    .prepare('SELECT n FROM icons ORDER BY ord, n LIMIT ? OFFSET ?')
    .bind(PER_FILE, (k - 1) * PER_FILE)
    .all<{ n: string }>();
  return results.length ? urlset(results.map(({ n }) => entry(`/icons/${n}`, `/img/icons/${n}.png`))) : null;
}

/* ------------------------------------------------------------------ pictures */

const INK = '#171729';
/** The colours the site shows illustrations in on light (lib/illustration.ts, no recolour). */
const ILL_COLOUR: Record<string, string> = { background: '#FFFFFF', ink: '#141416', primary: '#141416', secondary: '#ADADAE' };
/** Same width as the previews every visitor gets (apps/api/src/raster.ts › lockedTemplate). */
const ILL_WIDTH = 390;

async function image(path: string, env: AssetsEnv, iconSvg: (name: string) => Promise<string | null>): Promise<Response | null> {
  const m = /^\/img\/(icons|illustrations)\/([a-z0-9-]+)\.png$/.exec(path);
  if (!m || !NAME.test(m[2]!)) return null;
  const name = m[2]!;
  let svg: string;
  let width: number;
  if (m[1] === 'icons') {
    const icon = await iconSvg(name);
    if (!icon) return null;
    // the drawing on white with some room around it
    const inner = icon.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 36 36" fill="none"><rect x="-6" y="-6" width="36" height="36" fill="#fff"/>${inner.replace(/currentColor/g, INK)}</svg>`;
    width = 512;
  } else {
    const row = await env.OLLO_DB.prepare('SELECT stroke FROM illustrations WHERE n = ?').bind(name).first<{ stroke: string | null }>();
    if (!row?.stroke) return null;
    svg = row.stroke.replace(/\{\{(\w+)\}\}/g, (_, t: string) => ILL_COLOUR[t] ?? ILL_COLOUR.ink!);
    width = ILL_WIDTH;
  }
  await rasterReady();
  return new Response(png(svg, width) as unknown as BodyInit, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=604800' } });
}

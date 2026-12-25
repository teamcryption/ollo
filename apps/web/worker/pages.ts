// Server side of the pages that carry data. The prerendered HTML (out/*.html) gets the page's
// title, description and canonical URL, plus its first screen of data in
// <script id="ollo-ssr" type="application/json">, so the first paint needs no API round trip:
//   /                       headline numbers
//   /icons, /icons/animated the first page of icons with their Regular SVGs
//   /icons/<name>           + that icon's title and tags in the meta tags (404 if unknown)
//   /illustrations[/<name>] the first page of illustrations with their free Stroke templates
// Only plan-independent data goes in (free styles and templates), so the HTML can be cached publicly.
import { handleApi } from '../../api/src/index';
import type { AssetsEnv } from './assets';
import { mixFree } from '../lib/mix-free';

type Env = AssetsEnv & { ASSETS: Fetcher };
type Meta = { title: string; description: string };
type Page = { asset: string; meta: Meta; data: Record<string, unknown> } | { notFound: true };

const FIRST_ICONS = 120;
const FIRST_ILLUSTRATIONS = 24;
const NAME = /^[a-z0-9-]{1,80}$/;
const SITE = 'ollo';

/** True for the paths this module answers (everything else is a plain static file). */
export const isDataPage = (path: string) => path === '/' || /^\/(icons|illustrations)(\/[a-z0-9-]+)?\/?$/.test(path);

export async function handlePage(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  let page: Page;
  try {
    page = await build(path, url, env, ctx);
  } catch (e) {
    // data trouble must not take the page down: serve it without the head start
    console.error('[pages]', e instanceof Error ? e.message : e);
    page = { asset: assetFor(path), meta: defaultMeta(path), data: {} };
  }
  if ('notFound' in page) {
    const res = await env.ASSETS.fetch(new Request(new URL('/404.html', url), req));
    return new Response(res.body, { status: 404, headers: res.headers });
  }
  const html = await env.ASSETS.fetch(new Request(new URL(page.asset, url), { headers: req.headers }));
  if (!html.ok) return html;
  // the workers.dev copy names the public address, so search engines list only that one
  const site = url.hostname.endsWith('.workers.dev') ? 'https://ollolibrary.com' : url.origin;
  const canonical = `${site}${path === '/' ? '/' : path}`;
  const json = JSON.stringify(page.data).replace(/</g, '\\u003c');
  const out = new HTMLRewriter()
    .on('title', { element: (e) => void e.setInnerContent(page.meta.title) })
    .on('meta[name="description"]', { element: (e) => void e.setAttribute('content', page.meta.description) })
    .on('meta[property="og:title"], meta[name="twitter:title"]', { element: (e) => void e.setAttribute('content', page.meta.title) })
    .on('meta[property="og:description"], meta[name="twitter:description"]', { element: (e) => void e.setAttribute('content', page.meta.description) })
    .on('head', {
      element(e) {
        e.append(
          `<link rel="canonical" href="${esc(canonical)}">` +
            `<meta property="og:url" content="${esc(canonical)}">` +
            `<script id="ollo-ssr" type="application/json">${json}</script>`,
          { html: true },
        );
      },
    })
    .transform(html);
  const res = new Response(out.body, out);
  res.headers.set('Content-Type', 'text/html; charset=utf-8');
  // same HTML for every visitor (no plan-dependent data inside); short so new batches show quickly
  // a short stale window: after a deploy, old HTML (pointing at old scripts) is gone within ~2 minutes
  res.headers.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=60');
  res.headers.delete('ETag');
  return res;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const titleCase = (s: string) => s.replace(/^./, (c) => c.toUpperCase());

function assetFor(path: string) {
  if (path.startsWith('/icons')) return '/icons';
  if (path.startsWith('/illustrations')) return '/illustrations';
  return '/';
}
function defaultMeta(path: string): Meta {
  if (path.startsWith('/icons'))
    return { title: `Icons · ${SITE}`, description: 'Original icons in Light, Regular, Bold, Fill and Duotone, still or animated. Copy SVG in one click.' };
  if (path.startsWith('/illustrations'))
    return { title: `Isometric illustrations · ${SITE}`, description: 'Isometric illustrations in Stroke, Fill and Duotone, still, animated and live.' };
  return { title: 'ollo · Icons & Illustrations', description: 'Original icons and illustrations, static and animated. Copy SVG in one click.' };
}

/** One internal API call (signed-out access: free data only). */
async function api<T>(env: Env, ctx: ExecutionContext, origin: string, path: string): Promise<T> {
  const res = await handleApi(new Request(`${origin}/api${path}`), { DB: env.OLLO_DB, ASSETS: env.OLLO_R2 }, ctx, { prefix: '/api' });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json() as Promise<T>;
}

type IconRow = { n: string; t: string; c: string; g: string; m: string | null; b: number | null; mi: number | null };
type IllRow = { n: string; t: string; c: string; g: string; live: number | null; a: number | null; motion: string | null; free: number; stroke: string | null };

async function build(path: string, url: URL, env: Env, ctx: ExecutionContext): Promise<Page> {
  const [, section, name] = path.split('/');
  const data: Record<string, unknown> = {};
  let meta = defaultMeta(path);

  if (!section) {
    data.summary = await api(env, ctx, url.origin, '/v1/summary');
    return { asset: '/', meta, data };
  }

  if (section === 'icons') {
    if (name && name !== 'animated') {
      if (!NAME.test(name)) return { notFound: true };
      const icon = await env.OLLO_DB.prepare('SELECT n, t, g FROM icons WHERE n = ?').bind(name).first<{ n: string; t: string; g: string }>();
      if (!icon) return { notFound: true };
      const tags = icon.g.split(/\s+/).filter(Boolean).slice(0, 6).join(', ');
      meta = {
        title: `${icon.t} icon · ${SITE}`,
        description: `${icon.t} icon in Light, Regular, Bold, Fill and Duotone.${tags ? ` Related: ${tags}.` : ''} Copy the SVG in one click.`,
      };
    }
    // the default view (All icons, Most popular, no search) paints straight from this
    if (!url.searchParams.get('q') && name !== 'animated') {
      const { results } = await env.OLLO_DB.prepare('SELECT n, t, c, g, m, b, mi FROM icons ORDER BY ord LIMIT ?').bind(FIRST_ICONS).all<IconRow>();
      const items = results.map((r) => ({ n: r.n, t: r.t, c: r.c, g: r.g, ...(r.m && { m: r.m }), ...(r.b != null && { b: r.b }), ...(r.mi != null && { mi: r.mi }) }));
      const svg = await api<Record<string, string>>(env, ctx, url.origin, `/v1/icons/svg?style=regular&names=${items.map((i) => i.n).join(',')}`);
      data.icons = { style: 'regular', items, svg };
    }
    return { asset: '/icons', meta, data };
  }

  if (section === 'illustrations') {
    if (name) {
      if (!NAME.test(name)) return { notFound: true };
      const it = await env.OLLO_DB.prepare('SELECT n, t, g FROM illustrations WHERE n = ?').bind(name).first<{ n: string; t: string; g: string }>();
      if (!it) return { notFound: true };
      meta = {
        title: `${titleCase(it.t)} illustration · ${SITE}`,
        description: `${titleCase(it.t)}: an isometric illustration in Stroke, Fill and Duotone, still or animated.`,
      };
    }
    if (!url.searchParams.get('q')) {
      // the same order the page gives its full list: one free, two paid (lib/mix-free.ts)
      const pick = (free: 0 | 1, n: number) =>
        env.OLLO_DB.prepare(`SELECT n, t, c, g, live, a, motion, free, stroke FROM illustrations WHERE coalesce(free, 0) = ${free} ORDER BY ord LIMIT ?`).bind(n);
      const [free, paid] = await env.OLLO_DB.batch<IllRow>([pick(1, FIRST_ILLUSTRATIONS / 3), pick(0, (FIRST_ILLUSTRATIONS * 2) / 3)]);
      const first = mixFree([...free.results, ...paid.results].map((r) => ({ ...r, ...(r.free && { f: 1 as const }) })));
      data.illustrations = first.map((r) => ({
        n: r.n,
        t: r.t,
        c: r.c,
        g: r.g,
        ...(r.live && { live: 1 }),
        ...(r.a != null && { a: r.a }),
        motion: r.motion ? JSON.parse(r.motion) : null,
        ...(r.free && { f: 1 }),
        // free Stroke is the same for every plan; the rest loads per visitor from /api/v1
        types: r.free && r.stroke ? { stroke: r.stroke } : {},
      }));
    }
    return { asset: '/illustrations', meta, data };
  }
  return { notFound: true };
}

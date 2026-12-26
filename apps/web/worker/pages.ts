// Server side of the pages that carry data. The prerendered HTML (out/*.html) gets the page's
// title, description and canonical URL, plus its first screen of data in
// <script id="ollo-ssr" type="application/json">, so the first paint needs no API round trip:
//   /                       headline numbers
//   /icons, /icons/animated the first page of icons with their Regular SVGs
//   /icons/category/<id>, /illustrations/category/<id>   the first page of that category
//   /icons/<name>           + that icon's title and tags in the meta tags (404 if unknown)
//   /illustrations[/<name>] the first page of illustrations with their free Stroke templates
// Search engines also get structured data (JSON-LD) and, for readers without JavaScript, a plain
// version of the page in <noscript>: the same names, pictures and links the scripts draw.
// Only plan-independent data goes in (free styles and templates), so the HTML can be cached publicly.
import { handleApi } from '../../api/src/index';
import type { AssetsEnv } from './assets';
import { industryTitle } from '../lib/industries';
import { mixFree } from '../lib/mix-free';
import { PRICE } from '../lib/plans';
import { META, MIN_CATEGORY, SITE_URL, iconCategoryMeta, iconCategoryName, iconMeta, illustrationCategoryMeta, illustrationMeta, type Meta } from '../lib/seo';

type Env = AssetsEnv & { ASSETS: Fetcher };
type Link = [label: string, href: string];
/** The page without scripts: heading, text, an optional picture and links. */
type Plain = { heading: string; text: string; image?: string; lists: [title: string, links: Link[]][] };
type Page = { asset: string; meta: Meta; data: Record<string, unknown>; ld?: object[]; plain?: Plain } | { notFound: true };

const FIRST_ICONS = 120;
const FIRST_ILLUSTRATIONS = 24;
const NAME = /^[a-z0-9-]{1,80}$/;
const RELATED = 24;

/** True for the paths this module answers (everything else is a plain static file). */
export const isDataPage = (path: string) => path === '/' || /^\/(icons|illustrations)(\/[a-z0-9-]+|\/category\/[a-z0-9-]+)?\/?$/.test(path);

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
  const site = url.hostname.endsWith('.workers.dev') ? SITE_URL : url.origin;
  const canonical = `${site}${path === '/' ? '/' : path}`;
  // the client reads the title from here too, so document.title stays what search engines were given
  const json = script({ ...page.data, page: { path, title: page.meta.title } });
  const { ld = [], plain } = page;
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
            ld.map((o) => `<script type="application/ld+json">${script({ '@context': 'https://schema.org', ...o })}</script>`).join('') +
            `<script id="ollo-ssr" type="application/json">${json}</script>`,
          { html: true },
        );
      },
    })
    .on('body', { element: (e) => void (plain && e.append(noscript(plain), { html: true })) })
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
const script = (o: unknown) => JSON.stringify(o).replace(/</g, '\\u003c');

const noscript = (p: Plain) =>
  `<noscript><div class="plain"><h2>${esc(p.heading)}</h2><p>${esc(p.text)}</p>` +
  (p.image ? `<img src="${esc(p.image)}" alt="${esc(p.heading)}">` : '') +
  p.lists
    .filter(([, links]) => links.length)
    .map(([t, links]) => `<h3>${esc(t)}</h3><ul>${links.map(([l, href]) => `<li><a href="${esc(href)}">${esc(l)}</a></li>`).join('')}</ul>`)
    .join('') +
  '</div></noscript>';

const MAIN: Link[] = [
  ['Icon library', '/icons'],
  ['Animated icons', '/icons/animated'],
  ['Illustrations', '/illustrations'],
  ['Animated illustrations', '/illustrations/animated'],
  ['Pricing', '/pricing'],
];
const ORG = { '@type': 'Organization', name: 'ollo', url: `${SITE_URL}/` };
const crumbs = (...steps: Link[]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: steps.map(([name, href], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE_URL + href })),
});
const picture = (name: string, description: string, image: string) => ({
  '@type': 'ImageObject',
  name,
  description,
  contentUrl: SITE_URL + image,
  license: `${SITE_URL}/licence`,
  acquireLicensePage: `${SITE_URL}/pricing`,
  creditText: 'ollo',
  copyrightNotice: 'ollo',
  creator: ORG,
});

/** The free Regular drawing of one icon. */
export async function regularSvg(env: Env, ctx: ExecutionContext, origin: string, name: string): Promise<string | null> {
  return (await api<Record<string, string>>(env, ctx, origin, `/v1/icons/svg?style=regular&names=${name}`))[name] ?? null;
}

const iconCategories = async (env: Env) => (await env.OLLO_DB.prepare('SELECT id, title, count FROM categories ORDER BY ord').all<{ id: string; title: string; count: number }>()).results;
const illustrationCategories = async (env: Env) =>
  (await env.OLLO_DB.prepare('SELECT c AS id, count(*) AS count FROM illustrations GROUP BY c HAVING count(*) >= ? ORDER BY count(*) DESC').bind(MIN_CATEGORY).all<{ id: string; count: number }>()).results;
const iconCategoryLinks = (cats: { id: string; title: string }[]): Link[] => cats.map((c) => [iconCategoryName(c.title), `/icons/category/${c.id}`]);
const illustrationCategoryLinks = (cats: { id: string }[]): Link[] => cats.map((c) => [`${industryTitle(c.id)} illustrations`, `/illustrations/category/${c.id}`]);
/** The next ones in the same category (round to its start), so every asset is linked from another. */
async function related(env: Env, table: 'icons' | 'illustrations', it: { n: string; c: string; ord: number }) {
  const { results } = await env.OLLO_DB.prepare(`SELECT n, t FROM ${table} WHERE c = ?1 AND n <> ?2 ORDER BY ord <= ?3, ord LIMIT ${RELATED}`)
    .bind(it.c, it.n, it.ord)
    .all<{ n: string; t: string }>();
  return results;
}

function assetFor(path: string) {
  if (path.startsWith('/icons')) return '/icons';
  if (path.startsWith('/illustrations')) return '/illustrations';
  return '/';
}
function defaultMeta(path: string): Meta {
  if (path === '/icons/animated') return META.animatedIcons;
  if (path === '/illustrations/animated') return META.animatedIllustrations;
  if (path.startsWith('/icons')) return META.icons;
  if (path.startsWith('/illustrations')) return META.illustrations;
  return META.home;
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
  const [, section, name, id] = path.split('/');
  const data: Record<string, unknown> = {};
  let meta = defaultMeta(path);

  if (!section) {
    const [summary, icons, ills] = await Promise.all([api(env, ctx, url.origin, '/v1/summary'), iconCategories(env), illustrationCategories(env)]);
    data.summary = summary;
    return {
      asset: '/',
      meta,
      data,
      ld: [
        { '@type': 'WebSite', name: 'ollo', url: `${SITE_URL}/`, description: meta.description, publisher: ORG },
        { ...ORG, logo: `${SITE_URL}/icon.svg`, description: 'Original icons and isometric illustrations, static and animated.' },
        {
          '@type': 'Product',
          name: 'ollo Pro',
          description: META.pricing.description,
          image: `${SITE_URL}/share.png`,
          brand: { '@type': 'Brand', name: 'ollo' },
          offers: [
            { '@type': 'Offer', name: 'Pro, one year', price: PRICE.pro, priceCurrency: 'USD', url: `${SITE_URL}/pricing`, availability: 'https://schema.org/InStock' },
            { '@type': 'Offer', name: 'Lifetime', price: PRICE.lifetime, priceCurrency: 'USD', url: `${SITE_URL}/pricing`, availability: 'https://schema.org/InStock' },
          ],
        },
      ],
      plain: { heading: 'Icon library and illustrations', text: meta.description, lists: [['Browse', MAIN], ['Icons', iconCategoryLinks(icons)], ['Illustrations', illustrationCategoryLinks(ills)]] },
    };
  }

  const category = name === 'category' && id ? id : null;
  if (category && !NAME.test(category)) return { notFound: true };
  const item = name && !category && name !== 'animated' ? name : null;
  if (item && !NAME.test(item)) return { notFound: true };

  if (section === 'icons') {
    const top: Link = ['Icons', '/icons'];
    const cats = await iconCategories(env);
    let ld: object[] = [crumbs(['ollo', '/'], top)];
    let plain: Plain = { heading: name === 'animated' ? 'Animated icons' : 'Icon library', text: meta.description, lists: [['Browse', MAIN], ['Categories', iconCategoryLinks(cats)]] };
    if (name === 'animated') ld = [crumbs(['ollo', '/'], top, ['Animated icons', path])];
    if (category) {
      const cat = cats.find((c) => c.id === category);
      if (!cat) return { notFound: true };
      meta = iconCategoryMeta(cat.title, cat.count);
      ld = [crumbs(['ollo', '/'], top, [cat.title, path])];
      plain = { ...plain, heading: iconCategoryName(cat.title), text: meta.description };
      data.category = { id: cat.id, title: cat.title };
    }
    if (item) {
      const icon = await env.OLLO_DB.prepare('SELECT n, t, g, c, ord FROM icons WHERE n = ?').bind(item).first<{ n: string; t: string; g: string; c: string; ord: number }>();
      if (!icon) return { notFound: true };
      const tags = icon.g.split(/\s+/).filter(Boolean);
      const cat = cats.find((c) => c.id === icon.c);
      const img = `/img/icons/${icon.n}.png`;
      meta = iconMeta(icon.t, tags);
      ld = [crumbs(['ollo', '/'], top, ...(cat ? [[cat.title, `/icons/category/${cat.id}`] as Link] : []), [icon.t, path]), picture(`${icon.t} icon`, meta.description, img)];
      plain = {
        heading: `${icon.t} icon`,
        text: meta.description,
        image: img,
        lists: [
          [`More ${cat ? iconCategoryName(cat.title) : 'icons'}`, (await related(env, 'icons', icon)).map((r) => [`${r.t} icon`, `/icons/${r.n}`])],
          ['Browse', [...(cat ? iconCategoryLinks([cat]) : []), ...MAIN]],
        ],
      };
    }
    // the default view (All icons or one category, Most popular, no search) paints straight from this
    if (!url.searchParams.get('q') && name !== 'animated') {
      const { results } = await env.OLLO_DB.prepare(`SELECT n, t, c, g, m, b, mi FROM icons ${category ? 'WHERE c = ?2 ' : ''}ORDER BY ord LIMIT ?1`)
        .bind(...(category ? [FIRST_ICONS, category] : [FIRST_ICONS]))
        .all<IconRow>();
      const items = results.map((r) => ({ n: r.n, t: r.t, c: r.c, g: r.g, ...(r.m && { m: r.m }), ...(r.b != null && { b: r.b }), ...(r.mi != null && { mi: r.mi }) }));
      const svg = await api<Record<string, string>>(env, ctx, url.origin, `/v1/icons/svg?style=regular&names=${items.map((i) => i.n).join(',')}`);
      data.icons = { style: 'regular', collection: category ?? 'all', items, svg };
      if (!item) plain.lists.push(['Icons', items.map((i) => [`${i.t} icon`, `/icons/${i.n}`])]);
    }
    return { asset: '/icons', meta, data, ld, plain };
  }

  if (section === 'illustrations') {
    const top: Link = ['Illustrations', '/illustrations'];
    let ld: object[] = [crumbs(['ollo', '/'], top)];
    let plain: Plain = {
      heading: name === 'animated' ? 'Animated illustrations' : 'Isometric illustrations',
      text: meta.description,
      lists: [['Browse', MAIN], ['Categories', illustrationCategoryLinks(await illustrationCategories(env))]],
    };
    if (name === 'animated') ld = [crumbs(['ollo', '/'], top, ['Animated illustrations', path])];
    if (category) {
      const count = (await env.OLLO_DB.prepare('SELECT count(*) AS k FROM illustrations WHERE c = ?').bind(category).first<{ k: number }>())?.k ?? 0;
      if (!count) return { notFound: true };
      const title = industryTitle(category);
      meta = illustrationCategoryMeta(title, count);
      ld = [crumbs(['ollo', '/'], top, [title, path])];
      plain = { ...plain, heading: `${title} illustrations`, text: meta.description };
      data.category = { id: category, title };
    }
    if (item) {
      const it = await env.OLLO_DB.prepare('SELECT n, t, c, ord FROM illustrations WHERE n = ?').bind(item).first<{ n: string; t: string; c: string; ord: number }>();
      if (!it) return { notFound: true };
      const title = titleCase(it.t);
      const img = `/img/illustrations/${it.n}.png`;
      const cat: Link = [industryTitle(it.c), `/illustrations/category/${it.c}`];
      meta = illustrationMeta(it.t);
      ld = [crumbs(['ollo', '/'], top, cat, [title, path]), picture(`${title} illustration`, meta.description, img)];
      plain = {
        heading: `${title} illustration`,
        text: meta.description,
        image: img,
        lists: [
          [`More ${cat[0]} illustrations`, (await related(env, 'illustrations', it)).map((r) => [`${titleCase(r.t)} illustration`, `/illustrations/${r.n}`])],
          ['Browse', [[`${cat[0]} illustrations`, cat[1]], ...MAIN]],
        ],
      };
    }
    if (!url.searchParams.get('q')) {
      // the same order the page gives its full list: one free, two paid (lib/mix-free.ts)
      const pick = (free: 0 | 1, n: number) =>
        env.OLLO_DB.prepare(`SELECT n, t, c, g, live, a, motion, free, stroke FROM illustrations WHERE coalesce(free, 0) = ${free}${category ? ' AND c = ?2' : ''} ORDER BY ord LIMIT ?1`).bind(
          ...(category ? [n, category] : [n]),
        );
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
      if (!item) plain.lists.push(['Illustrations', first.map((r) => [`${titleCase(r.t)} illustration`, `/illustrations/${r.n}`])]);
    }
    return { asset: '/illustrations', meta, data, ld, plain };
  }
  return { notFound: true };
}

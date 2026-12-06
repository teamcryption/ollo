// ollo-api: read-only JSON API over D1 (ollo-db) + R2 (ollo-assets). Contract: docs/backend/ARCHITECTURE.md
import { searchIcons } from '../../web/lib/search';
import { decode, decodeFill, decodeOutline, ICON_STYLES, type FillRecord, type IconStyle, type OutlineRecord } from './decode';
import { CORS, HttpError, intParam, json, JSON_TYPE, NAME_RE, errorResponse, parseNames, withCors } from './http';
import { currentVersion, getAttrs, getBatchDates, getFreeIllustrations, getSearchData, metaValue } from './state';
import { ANON, figureOpen, iconOpen, illustrationOpen, ILL_TYPES, tier, type Access, type IllType } from './access';
import { lockedIcon, lockedTemplate, rasterReady } from './raster';
import { hairlineStyles } from '../../web/lib/hairline-styles';

export { ANON, type Access } from './access';

const MAX_ICON_NAMES = 200;
const MAX_ASSET_NAMES = 100;
/** D1 allows at most 100 bound parameters per statement. */
const D1_PARAMS = 100;
const EDGE_TTL = 'public, max-age=31536000';

/** The data bindings the API reads (the website Worker passes its own under these names). */
export type ApiEnv = { DB: D1Database; ASSETS: R2Bucket };
type Ctx = { req: Request; url: URL; env: ApiEnv; version: string; access: Access; ctx: ExecutionContext };
type Handler = (c: Ctx) => Promise<Response>;

/** Public API (ollo-api Worker): signed-out access, so Pro assets come back as previews only. */
export default {
  fetch: (req: Request, env: ApiEnv, ctx: ExecutionContext) => handleApi(req, env, ctx),
} satisfies ExportedHandler<ApiEnv>;

/**
 * The whole API. `prefix` is stripped first (the website serves it at /api/v1/…), `access` is
 * what the caller may have as vectors (access.ts).
 */
export async function handleApi(req: Request, env: ApiEnv, ctx: ExecutionContext, opts: { prefix?: string; access?: Access } = {}): Promise<Response> {
  try {
    return await handle(req, env, ctx, opts.prefix ?? '', opts.access ?? ANON);
  } catch (err) {
    if (err instanceof HttpError) return errorResponse(err.status, err.message);
    console.error('unhandled', err instanceof Error ? (err.stack ?? err.message) : err);
    return errorResponse(500, 'internal error');
  }
}

async function handle(req: Request, env: ApiEnv, ctx: ExecutionContext, prefix: string, access: Access): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...CORS, Vary: 'Accept-Encoding' } });
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const res = errorResponse(405, 'method not allowed');
    res.headers.set('Allow', 'GET, HEAD, OPTIONS');
    return res;
  }
  const url = new URL(req.url);
  let path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;
  if (prefix && path.startsWith(prefix)) path = path.slice(prefix.length) || '/';

  if (path === '/' || path === '/v1') return finish(req, json(ROOT, 200, { 'Cache-Control': 'public, max-age=3600' }));
  if (path === '/v1/version') return finish(req, await versionInfo(env));

  const handler = route(path);
  if (!handler) throw new HttpError(404, 'not found');
  const version = await currentVersion(env);
  return finish(req, await cached({ req, url, env, version, access, ctx }, ctx, handler));
}

function route(path: string): Handler | null {
  switch (path) {
    case '/v1/index':
      return snapshot('index.json');
    case '/v1/motion':
      return snapshot('motion.json');
    case '/v1/illustrations':
      return illustrationList;
    case '/v1/categories':
      return categories;
    case '/v1/icons/svg':
      return iconSvgs;
    case '/v1/icons/motion':
      return iconMotion;
    case '/v1/summary':
      return summary;
    case '/v1/search':
      return search;
    case '/v1/illustrations/templates':
      return templates;
    case '/v1/hairline/kernel':
      return kernel;
    case '/v1/hairline/figures':
      return figures;
  }
  const m = /^\/v1\/icons\/([^/]+)$/.exec(path);
  if (m) return iconDetail(decodeURIComponent(m[1]!));
  return null;
}

const ROOT = {
  name: 'ollo-api',
  docs: 'docs/backend/ARCHITECTURE.md',
  endpoints: [
    '/v1/version',
    '/v1/index',
    '/v1/motion',
    '/v1/categories',
    '/v1/icons/svg?style=&names=',
    '/v1/icons/motion?names=',
    '/v1/icons/:name',
    '/v1/summary',
    '/v1/search?q=&collection=&limit=&offset=',
    '/v1/illustrations',
    '/v1/illustrations/templates?names=',
    '/v1/hairline/kernel',
    '/v1/hairline/figures?names=',
  ],
};

/** CORS + Vary on everything; HEAD drops the body. */
function finish(req: Request, res: Response): Response {
  withCors(res);
  return req.method === 'HEAD' ? new Response(null, res) : res;
}

/**
 * Edge cache (caches.default) keyed by the normalised URL with v=<current version>, so a new import
 * misses naturally. Stored with a 1-year TTL; the client-facing Cache-Control depends on whether
 * the caller pinned the current version (?v=), pinned a stale one, or pinned none.
 */
async function cached(c: Ctx, ctx: ExecutionContext, handler: Handler): Promise<Response> {
  // a paid plan's responses hold vectors: never shared, never served to another plan
  const t = tier(c.access);
  const open = t === 'open';
  const etag = open ? `"${c.version}"` : `"${c.version}-${t}"`;
  const asked = c.url.searchParams.get('v');
  const cacheControl = !open
    ? 'private, max-age=300'
    : asked === c.version
      ? 'public, max-age=31536000, immutable'
      : asked
        ? 'public, max-age=60'
        : 'public, max-age=300, s-maxage=31536000';

  const inm = c.req.headers.get('If-None-Match');
  if (inm && inm.split(',').some((t) => t.trim().replace(/^W\//, '') === etag)) {
    return new Response(null, { status: 304, headers: { ETag: etag, 'Cache-Control': cacheControl } });
  }

  const keyUrl = new URL(c.url);
  keyUrl.searchParams.delete('v');
  keyUrl.searchParams.sort();
  keyUrl.searchParams.set('v', c.version);
  keyUrl.searchParams.set('tier', t);
  const key = new Request(keyUrl.toString(), { method: 'GET' });
  const cache = caches.default;

  let res = await cache.match(key);
  if (res) {
    res = new Response(res.body, res);
  } else {
    res = await handler(c);
    if (res.status !== 200) return res;
    res.headers.set('ETag', etag);
    res.headers.set('Cache-Control', EDGE_TTL);
    ctx.waitUntil(cache.put(key, res.clone()));
    res = new Response(res.body, res);
  }
  res.headers.set('ETag', etag);
  res.headers.set('Cache-Control', cacheControl);
  return res;
}

// ---------- handlers ----------

async function versionInfo(env: ApiEnv): Promise<Response> {
  const version = await currentVersion(env);
  const { results } = await env.DB.prepare("SELECT key, value FROM meta WHERE key IN ('counts', 'updated_at')").all<{ key: string; value: string }>();
  const meta = Object.fromEntries(results.map((r) => [r.key, safeJson(r.value)]));
  return json({ version, counts: meta.counts ?? null, updated_at: meta.updated_at ?? null }, 200, { 'Cache-Control': 'public, max-age=30' });
}

/** Stream an R2 snapshot body as-is (no parse). */
function snapshot(file: string): Handler {
  return async ({ env, version }) => {
    const obj = await env.ASSETS.get(`v/${version}/${file}`);
    if (!obj) throw new HttpError(503, `snapshot ${file} missing for version ${version}`);
    return new Response(obj.body, { headers: { 'Content-Type': JSON_TYPE, 'Content-Length': String(obj.size) } });
  };
}

const categories: Handler = async ({ env }) => {
  const { results } = await env.DB.prepare('SELECT id, title, count FROM categories ORDER BY ord').all<{ id: string; title: string; count: number }>();
  return json(results);
};

/** Run `SELECT <cols> FROM <table> WHERE n IN (...)` in ≤100-param statements, one DB.batch round trip. */
async function selectByNames<T>(env: ApiEnv, sql: (placeholders: string) => string, names: string[]): Promise<T[]> {
  const stmts: D1PreparedStatement[] = [];
  for (let i = 0; i < names.length; i += D1_PARAMS) {
    const part = names.slice(i, i + D1_PARAMS);
    stmts.push(env.DB.prepare(sql(part.map(() => '?').join(','))).bind(...part));
  }
  const out = await (stmts.length === 1 ? Promise.all([stmts[0]!.all<T>()]) : env.DB.batch<T>(stmts));
  return out.flatMap((r) => r.results);
}

function parseStyle(url: URL): IconStyle {
  const s = url.searchParams.get('style') ?? 'regular';
  if (!(ICON_STYLES as readonly string[]).includes(s)) throw new HttpError(400, `style must be one of ${ICON_STYLES.join('|')}`);
  return s as IconStyle;
}

/** `{ "<name>": "<svg>" }`; icons the caller has no plan for come back as raster previews. */
const iconSvgs: Handler = async ({ url, env, version, access }) => {
  const style = parseStyle(url);
  const names = parseNames(url, MAX_ICON_NAMES);
  const col = style === 'fill' ? 'f' : 'o';
  const [attrs, dates, rows] = await Promise.all([
    getAttrs(env, version),
    getBatchDates(env, version),
    selectByNames<{ n: string; b: number | null; r: string | null }>(env, (p) => `SELECT n, b, ${col} AS r FROM icons WHERE n IN (${p})`, names),
  ]);
  const byName = new Map(rows.map((r) => [r.n, r]));
  const out: Record<string, string> = {};
  for (const n of names) {
    const row = byName.get(n);
    if (row?.r == null) continue;
    const svg = style === 'fill' ? decodeFill(JSON.parse(row.r) as FillRecord, attrs) : decodeOutline(JSON.parse(row.r) as OutlineRecord, style, attrs);
    if (!svg) continue;
    if (iconOpen(access, style, row.b, dates)) out[n] = svg;
    else {
      await rasterReady();
      out[n] = lockedIcon(svg, `pv-${style}-${n}`);
    }
  }
  return json(out);
};

/** Motion spec per animated icon: `{ "<name>": spec }`; still icons and unknown names omitted. */
const iconMotion: Handler = async ({ url, env }) => {
  const names = parseNames(url, MAX_ICON_NAMES);
  const rows = await selectByNames<{ n: string; spec: string }>(
    env,
    (p) => `SELECT i.n, m.spec FROM icons i JOIN motion m ON m.id = i.mi WHERE i.n IN (${p})`,
    names,
  );
  const byName = new Map(rows.map((r) => [r.n, r.spec]));
  const out: Record<string, unknown> = {};
  for (const n of names) {
    const spec = byName.get(n);
    if (spec != null) out[n] = JSON.parse(spec);
  }
  return json(out);
};

/** Headline numbers for pages that do not need the whole index (the landing page). */
const summary: Handler = async ({ env, version }) => {
  const [total, latest, counts] = await Promise.all([
    metaValue<number>(env, 'total'),
    metaValue<number>(env, 'latest'),
    metaValue<{ latestCount?: number }>(env, 'counts'),
  ]);
  return json({ version, total: total ?? 0, latest: latest ?? 0, latestCount: counts?.latestCount ?? 0 });
};

function iconDetail(name: string): Handler {
  return async ({ env, version, access }) => {
    if (!NAME_RE.test(name)) throw new HttpError(400, 'invalid icon name (allowed: [a-z0-9-], 1-80 chars)');
    const [attrs, dates, row] = await Promise.all([
      getAttrs(env, version),
      getBatchDates(env, version),
      env.DB.prepare('SELECT i.n, i.t, i.c, i.g, i.m, i.b, i.o, i.f, m.spec FROM icons i LEFT JOIN motion m ON m.id = i.mi WHERE i.n = ?')
        .bind(name)
        .first<{ n: string; t: string; c: string; g: string; m: string | null; b: number | null; o: string | null; f: string | null; spec: string | null }>(),
    ]);
    if (!row) throw new HttpError(404, `icon not found: ${name}`);
    const o = row.o ? (JSON.parse(row.o) as OutlineRecord) : null;
    const f = row.f ? (JSON.parse(row.f) as FillRecord) : null;
    const svg: Partial<Record<IconStyle, string | null>> = {};
    for (const s of ICON_STYLES) {
      const v = decode(s, attrs, o, f) ?? null;
      if (v && !iconOpen(access, s, row.b, dates)) {
        await rasterReady();
        svg[s] = lockedIcon(v, `pv-${s}-${row.n}`, 192);
      } else svg[s] = v;
    }
    return json({
      n: row.n,
      t: row.t,
      c: row.c,
      g: row.g,
      ...(row.m != null && { m: row.m }),
      ...(row.b != null && { b: row.b }),
      motion: row.spec ? JSON.parse(row.spec) : null,
      svg,
    });
  };
}

const search: Handler = async ({ url, env, version }) => {
  const q = (url.searchParams.get('q') ?? '').slice(0, 200);
  const collection = url.searchParams.get('collection') || null;
  if (collection !== null && !NAME_RE.test(collection)) throw new HttpError(400, 'invalid collection');
  const limit = Math.min(intParam(url, 'limit', 60, 1, 1_000_000), 500);
  const offset = intParam(url, 'offset', 0, 0, 1_000_000);
  const data = await getSearchData(env, version);
  const pool = collection ? (data.byCategory.get(collection) ?? []) : data.icons;
  const hits = searchIcons(pool, q, data.catTitles);
  return json({
    total: hits.length,
    items: hits.slice(offset, offset + limit).map(({ n, t, c, g, m, b }) => ({ n, t, c, g, m, b })),
  });
};

/**
 * `{ "<name>": { stroke, fill?, duotone? } }`. Types the caller has no plan for come back as
 * raster preview templates (same {{tokens}}), cached in R2 per data version.
 */
const templates: Handler = async ({ url, env, version, access, ctx }) => {
  const names = parseNames(url, MAX_ASSET_NAMES);
  const [free, rows] = await Promise.all([
    getFreeIllustrations(env, version),
    selectByNames<{ n: string; live: number | null; stroke: string | null; fill: string | null; duotone: string | null }>(
      env,
      (p) => `SELECT n, live, stroke, fill, duotone FROM illustrations WHERE n IN (${p})`,
      names,
    ),
  ]);
  const byName = new Map(rows.map((r) => [r.n, r]));
  const out: Record<string, Partial<Record<IllType, string>>> = {};
  const jobs: Promise<void>[] = [];
  for (const n of names) {
    const r = byName.get(n);
    if (!r) continue;
    const isFree = free.has(n);
    const types: Partial<Record<IllType, string>> = {};
    if (r.stroke != null) types.stroke = r.stroke;
    if (r.fill != null) types.fill = r.fill;
    if (r.duotone != null) types.duotone = r.duotone;
    const locked = ILL_TYPES.filter((t) => !illustrationOpen(access, isFree, t));
    // a live figure ships Stroke only and the site derives the rest; a preview must hold all three
    if (locked.length && r.live && types.stroke && !types.fill) Object.assign(types, hairlineStyles(types.stroke));
    for (const t of locked) {
      const tpl = types[t];
      if (tpl != null) jobs.push(previewTemplate(env, ctx, n, t, tpl).then((svg) => void (types[t] = svg)));
    }
    out[n] = types;
  }
  // R2 reads run together; a cold preview (not yet rendered) costs ~0.1-0.3 s of CPU each
  await Promise.all(jobs);
  return json(out);
};

/** Keyed by the template's content hash, so previews survive data syncs that don't change the drawing. */
async function previewTemplate(env: ApiEnv, ctx: ExecutionContext, name: string, type: IllType, tpl: string): Promise<string> {
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(tpl)))]
    .slice(0, 8)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  const key = `previews/ill/${name}.${type}.${hash}.svg`;
  const hit = await env.ASSETS.get(key);
  if (hit) return hit.text();
  await rasterReady();
  const svg = lockedTemplate(tpl, `pv-${type}-${name}`);
  ctx.waitUntil(env.ASSETS.put(key, svg, { httpMetadata: { contentType: 'image/svg+xml' } }));
  return svg;
}

/** The illustration list with `f: 1` on the free ones (snapshot + D1 free set, per version). */
const illustrationList: Handler = async ({ env, version }) => {
  const [obj, free] = await Promise.all([env.ASSETS.get(`v/${version}/illustrations.json`), getFreeIllustrations(env, version)]);
  if (!obj) throw new HttpError(503, `snapshot illustrations.json missing for version ${version}`);
  const items = (await obj.json()) as { n: string; f?: 1 }[];
  for (const it of items) if (free.has(it.n)) it.f = 1;
  return json(items);
};

const kernel: Handler = async ({ env }) => {
  const code = await metaValue<string>(env, 'hairline_kernel');
  if (typeof code !== 'string') throw new HttpError(503, 'hairline kernel missing');
  return new Response(code, { headers: { 'Content-Type': 'application/javascript; charset=utf-8' } });
};

const figures: Handler = async ({ url, env, version, access }) => {
  const freeSet = await getFreeIllustrations(env, version);
  const names = parseNames(url, MAX_ASSET_NAMES).filter((n) => figureOpen(access, freeSet.has(n)));
  if (!names.length) return json({});
  const rows = await selectByNames<{ n: string; code: string }>(env, (p) => `SELECT n, code FROM hairline_figures WHERE n IN (${p})`, names);
  const byName = new Map(rows.map((r) => [r.n, r.code]));
  const out: Record<string, string> = {};
  for (const n of names) {
    const code = byName.get(n);
    if (code != null) out[n] = code;
  }
  return json(out);
};

function safeJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

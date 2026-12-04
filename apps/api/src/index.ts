// ollo-api: read-only JSON API over D1 (ollo-db) + R2 (ollo-assets). Contract: docs/backend/ARCHITECTURE.md
import { searchIcons } from '../../web/lib/search';
import { decode, decodeFill, decodeOutline, ICON_STYLES, type FillRecord, type IconStyle, type OutlineRecord } from './decode';
import { CORS, HttpError, intParam, json, JSON_TYPE, NAME_RE, errorResponse, parseNames, withCors } from './http';
import { currentVersion, getAttrs, getSearchData, metaValue } from './state';

const MAX_ICON_NAMES = 200;
const MAX_ASSET_NAMES = 100;
/** D1 allows at most 100 bound parameters per statement. */
const D1_PARAMS = 100;
const EDGE_TTL = 'public, max-age=31536000';

type Ctx = { req: Request; url: URL; env: Env; version: string };
type Handler = (c: Ctx) => Promise<Response>;

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    try {
      return await handle(req, env, ctx);
    } catch (err) {
      if (err instanceof HttpError) return errorResponse(err.status, err.message);
      console.error('unhandled', err instanceof Error ? (err.stack ?? err.message) : err);
      return errorResponse(500, 'internal error');
    }
  },
} satisfies ExportedHandler<Env>;

async function handle(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...CORS, Vary: 'Accept-Encoding' } });
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const res = errorResponse(405, 'method not allowed');
    res.headers.set('Allow', 'GET, HEAD, OPTIONS');
    return res;
  }
  const url = new URL(req.url);
  const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;

  if (path === '/' || path === '/v1') return finish(req, json(ROOT, 200, { 'Cache-Control': 'public, max-age=3600' }));
  if (path === '/v1/version') return finish(req, await versionInfo(env));

  const handler = route(path);
  if (!handler) throw new HttpError(404, 'not found');
  const version = await currentVersion(env);
  return finish(req, await cached({ req, url, env, version }, ctx, handler));
}

function route(path: string): Handler | null {
  switch (path) {
    case '/v1/index':
      return snapshot('index.json');
    case '/v1/motion':
      return snapshot('motion.json');
    case '/v1/illustrations':
      return snapshot('illustrations.json');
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
  const etag = `"${c.version}"`;
  const asked = c.url.searchParams.get('v');
  const cacheControl =
    asked === c.version ? 'public, max-age=31536000, immutable' : asked ? 'public, max-age=60' : 'public, max-age=300, s-maxage=31536000';

  const inm = c.req.headers.get('If-None-Match');
  if (inm && inm.split(',').some((t) => t.trim().replace(/^W\//, '') === etag)) {
    return new Response(null, { status: 304, headers: { ETag: etag, 'Cache-Control': cacheControl } });
  }

  const keyUrl = new URL(c.url);
  keyUrl.searchParams.delete('v');
  keyUrl.searchParams.sort();
  keyUrl.searchParams.set('v', c.version);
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

async function versionInfo(env: Env): Promise<Response> {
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
async function selectByNames<T>(env: Env, sql: (placeholders: string) => string, names: string[]): Promise<T[]> {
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

const iconSvgs: Handler = async ({ url, env, version }) => {
  const style = parseStyle(url);
  const names = parseNames(url, MAX_ICON_NAMES);
  const col = style === 'fill' ? 'f' : 'o';
  const [attrs, rows] = await Promise.all([
    getAttrs(env, version),
    selectByNames<{ n: string; r: string | null }>(env, (p) => `SELECT n, ${col} AS r FROM icons WHERE n IN (${p})`, names),
  ]);
  const byName = new Map(rows.map((r) => [r.n, r.r]));
  const out: Record<string, string> = {};
  for (const n of names) {
    const raw = byName.get(n);
    if (raw == null) continue;
    const svg = style === 'fill' ? decodeFill(JSON.parse(raw) as FillRecord, attrs) : decodeOutline(JSON.parse(raw) as OutlineRecord, style, attrs);
    if (svg) out[n] = svg;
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
  return async ({ env, version }) => {
    if (!NAME_RE.test(name)) throw new HttpError(400, 'invalid icon name (allowed: [a-z0-9-], 1-80 chars)');
    const [attrs, row] = await Promise.all([
      getAttrs(env, version),
      env.DB.prepare('SELECT i.n, i.t, i.c, i.g, i.m, i.b, i.o, i.f, m.spec FROM icons i LEFT JOIN motion m ON m.id = i.mi WHERE i.n = ?')
        .bind(name)
        .first<{ n: string; t: string; c: string; g: string; m: string | null; b: number | null; o: string | null; f: string | null; spec: string | null }>(),
    ]);
    if (!row) throw new HttpError(404, `icon not found: ${name}`);
    const o = row.o ? (JSON.parse(row.o) as OutlineRecord) : null;
    const f = row.f ? (JSON.parse(row.f) as FillRecord) : null;
    const svg: Partial<Record<IconStyle, string | null>> = {};
    for (const s of ICON_STYLES) svg[s] = decode(s, attrs, o, f) ?? null;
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

const templates: Handler = async ({ url, env }) => {
  const names = parseNames(url, MAX_ASSET_NAMES);
  const rows = await selectByNames<{ n: string; stroke: string | null; fill: string | null; duotone: string | null }>(
    env,
    (p) => `SELECT n, stroke, fill, duotone FROM illustrations WHERE n IN (${p})`,
    names,
  );
  const byName = new Map(rows.map((r) => [r.n, r]));
  const out: Record<string, { stroke?: string; fill?: string; duotone?: string }> = {};
  for (const n of names) {
    const r = byName.get(n);
    if (!r) continue;
    out[n] = {
      ...(r.stroke != null && { stroke: r.stroke }),
      ...(r.fill != null && { fill: r.fill }),
      ...(r.duotone != null && { duotone: r.duotone }),
    };
  }
  return json(out);
};

const kernel: Handler = async ({ env }) => {
  const code = await metaValue<string>(env, 'hairline_kernel');
  if (typeof code !== 'string') throw new HttpError(503, 'hairline kernel missing');
  return new Response(code, { headers: { 'Content-Type': 'application/javascript; charset=utf-8' } });
};

const figures: Handler = async ({ url, env }) => {
  const names = parseNames(url, MAX_ASSET_NAMES);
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

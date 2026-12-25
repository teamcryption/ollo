import { applyD1Migrations, createExecutionContext, env, waitOnExecutionContext } from 'cloudflare:test';
import { beforeAll, describe, expect, it } from 'vitest';
import worker, { handleApi, type Access } from '../src/index';
import fixtureSql from './fixture.sql?raw';
import currentJson from './fixture/r2/current.json?raw';
import indexJson from './fixture/r2/v/test-1/index.json?raw';
import motionJson from './fixture/r2/v/test-1/motion.json?raw';
import illustrationsJson from './fixture/r2/v/test-1/illustrations.json?raw';
import expected from './fixture/expected.json';

const V = expected.version;
const STYLES = ['light', 'regular', 'bold', 'duotone', 'fill'] as const;
type Svgs = Record<string, Record<(typeof STYLES)[number], string | undefined>>;
const svgs = expected.svg as unknown as Svgs;

async function call(path: string, init?: RequestInit): Promise<Response> {
  const ctx = createExecutionContext();
  const res = await worker.fetch(new Request(`https://api.test${path}`, init), env, ctx);
  await waitOnExecutionContext(ctx);
  return res;
}
const LIFETIME: Access = { plan: 'lifetime' };
/** The website's /api/v1 mount with a signed-in plan (default: Lifetime = every vector). */
async function callAs(path: string, access: Access = LIFETIME): Promise<Response> {
  const ctx = createExecutionContext();
  const res = await handleApi(new Request(`https://site.test/api${path}`), env, ctx, { prefix: '/api', access });
  await waitOnExecutionContext(ctx);
  return res;
}
async function get<T = any>(path: string, access?: Access | 'anon'): Promise<{ res: Response; body: T }> {
  const res = access === 'anon' ? await call(path) : await callAs(path, access);
  const text = await res.text();
  let body: any = text;
  if ((res.headers.get('content-type') ?? '').includes('json')) body = JSON.parse(text);
  return { res, body };
}

beforeAll(async () => {
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
  await env.DB.exec(fixtureSql.trim());
  await env.ASSETS.put('current.json', currentJson);
  await env.ASSETS.put(`v/${V}/index.json`, indexJson);
  await env.ASSETS.put(`v/${V}/motion.json`, motionJson);
  await env.ASSETS.put(`v/${V}/illustrations.json`, illustrationsJson);
  await env.DB.prepare("UPDATE illustrations SET free = 1 WHERE n = 'envelopemoist'").run();
});

describe('access: Free and signed out get previews of Pro assets', () => {
  const isPreview = (svg: string) => svg.includes('data-ollo-preview') && !svg.includes('<path');
  it('icons: Light, Regular and Bold are vectors, Fill/Duotone are raster previews', async () => {
    const names = expected.names.join(',');
    for (const style of STYLES) {
      const { body } = await get(`/v1/icons/svg?style=${style}&names=${names}`, 'anon');
      for (const n of expected.names) {
        if (!svgs[n]![style]) continue;
        if (style !== 'fill' && style !== 'duotone') expect(body[n]).toBe(svgs[n]![style]);
        else expect(isPreview(body[n]), `${n} ${style}`).toBe(true);
      }
    }
  });
  it('icon detail locks the Pro styles too', async () => {
    const { body } = await get('/v1/icons/home', { plan: 'free' });
    expect(body.svg.regular).toBe(svgs.home!.regular);
    expect(body.svg.bold).toBe(svgs.home!.bold);
    expect(isPreview(body.svg.fill)).toBe(true);
  });
  it('Pro opens batches released until batchesUntil', async () => {
    const pro = await get('/v1/icons/svg?style=fill&names=home', { plan: 'pro', batchesUntil: '2999-01-01' });
    expect(pro.body.home).toBe(svgs.home!.fill);
    expect(pro.res.headers.get('cache-control')).toBe('private, max-age=300');
    expect(pro.res.headers.get('etag')).toContain('-pro-');
  });
  it('illustrations: free ones open in every type, the rest are preview templates', async () => {
    const { body: list } = await get('/v1/illustrations', 'anon');
    expect(list.find((i: { n: string }) => i.n === 'envelopemoist').f).toBe(1);
    const names = Object.keys(expected.templates);
    const { body } = await get(`/v1/illustrations/templates?names=${names.join(',')}`, 'anon');
    for (const n of names) {
      if (n === 'envelopemoist') expect(body[n]).toEqual({ stroke: (expected.templates as any)[n].stroke, fill: 'derive', duotone: 'derive' });
      else
        for (const [t, tpl] of Object.entries(body[n] as Record<string, string>)) {
          expect(isPreview(tpl), `${n} ${t}`).toBe(true);
          expect(tpl).toContain('{{background}}');
        }
      expect(Object.keys(body[n]).sort()).toEqual(['duotone', 'fill', 'stroke']);
    }
    // previews are stored in D1 once and served from there (same bytes next time)
    const { n: stored } = (await env.DB.prepare('SELECT count(*) AS n FROM ill_previews').first<{ n: number }>())!;
    expect(stored).toBe((names.length - 1) * 3);
    const again = await get(`/v1/illustrations/templates?names=${names.join(',')}&x=2`, 'anon');
    expect(again.body).toEqual(body);
  });
  it('illustrations: types= returns only the asked types', async () => {
    const names = Object.keys(expected.templates);
    const { body } = await get(`/v1/illustrations/templates?types=fill&names=${names.join(',')}`, 'anon');
    for (const n of names) expect(Object.keys(body[n])).toEqual(n === 'envelopemoist' ? ['fill', 'stroke'] : ['fill']);
    const paid = await get(`/v1/illustrations/templates?types=fill&names=${names.join(',')}`);
    for (const n of names) expect(paid.body[n]).toEqual({ fill: 'derive', stroke: (expected.templates as any)[n].stroke });
    expect((await call('/v1/illustrations/templates?types=bold&names=cajon')).status).toBe(400);
  });
  it('hairline figures: none of these are free', async () => {
    const { body } = await get('/v1/hairline/figures?names=petscale,magnet', 'anon');
    expect(body).toEqual({});
  });
});

describe('/v1/hairline/preview: a figure\'s recorded lap', () => {
  const path = '/v1/hairline/preview/stroke/magnet.mp4';
  it('is open to everyone, whole or in ranges', async () => {
    await env.ASSETS.put('previews/stroke/magnet.mp4', new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]));
    const whole = await call(path);
    expect(whole.status).toBe(200);
    expect(whole.headers.get('content-type')).toBe('video/mp4');
    expect((await whole.arrayBuffer()).byteLength).toBe(10);
    for (const [ask, range, bytes] of [
      ['bytes=0-1', 'bytes 0-1/10', [0, 1]],
      ['bytes=7-', 'bytes 7-9/10', [7, 8, 9]],
      ['bytes=-2', 'bytes 8-9/10', [8, 9]],
    ] as const) {
      const part = await call(path, { headers: { Range: ask } });
      expect(part.status, ask).toBe(206);
      expect(part.headers.get('content-range')).toBe(range);
      expect([...new Uint8Array(await part.arrayBuffer())]).toEqual(bytes);
    }
  });
  it('404 when there is none, and nothing but the three types', async () => {
    expect((await call('/v1/hairline/preview/fill/nothere.mp4')).status).toBe(404);
    expect((await call('/v1/hairline/preview/bold/magnet.mp4')).status).toBe(404);
  });
});

describe('version + snapshots', () => {
  it('/v1/version', async () => {
    const { res, body } = await get('/v1/version');
    expect(res.status).toBe(200);
    expect(body).toEqual({ version: V, counts: expected.counts, updated_at: '2026-12-02T00:00:00.000Z' });
    expect(res.headers.get('cache-control')).toBe('public, max-age=30');
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
  });

  it.each([
    ['/v1/index', indexJson],
    ['/v1/motion', motionJson],
  ])('%s streams the R2 snapshot byte-for-byte', async (path, raw) => {
    const res = await call(path);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(res.headers.get('etag')).toBe(`"${V}-2"`);
    expect(res.headers.get('vary')).toBe('Accept-Encoding');
    expect(await res.text()).toBe(raw);
  });

  it('/v1/categories', async () => {
    const { body } = await get('/v1/categories');
    expect(body.length).toBe(43);
    expect(body[0]).toEqual({ id: 'interface', title: 'Interface', count: 1665 });
  });
});

it('/v1/illustrations is the snapshot plus f: 1 on free items', async () => {
  const { body } = await get('/v1/illustrations', 'anon');
  const want = JSON.parse(illustrationsJson).map((i: { n: string }) => (i.n === 'envelopemoist' ? { ...i, f: 1 } : i));
  expect(body).toEqual(want);
});

describe('/v1/icons/svg', () => {
  it.each(STYLES)('matches web decode() for every fixture icon in %s', async (style) => {
    const { res, body } = await get(`/v1/icons/svg?style=${style}&names=${expected.names.join(',')}`);
    expect(res.status).toBe(200);
    const want: Record<string, string> = {};
    for (const n of expected.names) if (svgs[n]![style]) want[n] = svgs[n]![style]!;
    expect(body).toEqual(want);
  });

  it('home in all 5 styles equals decode() of the static files', async () => {
    for (const style of STYLES) {
      const { body } = await get(`/v1/icons/svg?style=${style}&names=home`);
      expect(body.home).toBe(svgs.home![style]);
      expect(body.home).toMatch(/^<svg viewBox="0 0 24 24"/);
    }
  });

  it('dedupes, trims and omits unknown names; defaults to regular', async () => {
    const { body } = await get('/v1/icons/svg?names=home,%20home,nope-icon,,bell');
    expect(Object.keys(body)).toEqual(['home', 'bell']);
    expect(body.home).toBe(svgs.home!.regular);
  });

  it('handles > 100 names (D1 batch split)', async () => {
    const names = [...Array.from({ length: 180 }, (_, i) => `missing-${i}`), 'home', 'user'];
    const { res, body } = await get(`/v1/icons/svg?style=bold&names=${names.join(',')}`);
    expect(res.status).toBe(200);
    expect(body).toEqual({ home: svgs.home!.bold, user: svgs.user!.bold });
  });

  it.each([
    ['?style=thin&names=home', 400],
    ['?style=regular', 400],
    ['?names=Home', 400],
    ['?names=home;drop', 400],
    [`?names=${'a'.repeat(81)}`, 400],
    [`?names=${Array.from({ length: 201 }, (_, i) => `i${i}`).join(',')}`, 400],
  ])('rejects %s', async (qs, status) => {
    const { res, body } = await get(`/v1/icons/svg${qs}`);
    expect(res.status).toBe(status);
    expect(typeof body.error).toBe('string');
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
  });
});

describe('/v1/icons/motion + /v1/summary', () => {
  it('returns the spec of animated icons only, same as /v1/icons/:name', async () => {
    const { res, body } = await get('/v1/icons/motion?names=home,user,nope-icon');
    expect(res.status).toBe(200);
    expect(Object.keys(body)).toEqual(['home']);
    expect(body.home).toEqual((await get('/v1/icons/home')).body.motion);
  });
  it('summary carries the landing numbers', async () => {
    const { res, body } = await get('/v1/summary');
    expect(res.status).toBe(200);
    const index = JSON.parse(indexJson);
    expect(body).toEqual({ version: V, total: index.total, latest: index.latest, latestCount: expected.counts.latestCount });
  });
});

describe('/v1/icons/:name', () => {
  it('returns meta, motion and all styles', async () => {
    const { res, body } = await get('/v1/icons/home');
    expect(res.status).toBe(200);
    expect(body).toMatchObject({ n: 'home', t: 'Home', c: 'navigation', m: 'draw' });
    expect(body.motion).toMatchObject({ duration: expect.any(Number), tracks: expect.any(Array) });
    for (const s of STYLES) expect(body.svg[s]).toBe(svgs.home![s]);
  });
  it('motion is null when the icon has none', async () => {
    const { body } = await get('/v1/icons/user');
    expect(body.motion).toBeNull();
    expect(body.m).toBeUndefined();
  });
  it('404 for unknown, 400 for invalid', async () => {
    expect((await call('/v1/icons/does-not-exist')).status).toBe(404);
    expect((await call('/v1/icons/Bad_Name')).status).toBe(400);
  });
});

describe('/v1/search', () => {
  it.each(Object.entries(expected.searches))('q=%j matches apps/web/lib/search.ts', async (q, names) => {
    const { body } = await get(`/v1/search?q=${encodeURIComponent(q)}&limit=500`);
    expect(body.total).toBe(names.length);
    expect(body.items.map((i: { n: string }) => i.n)).toEqual(names);
  });
  it('items carry {n,t,c,g,m,b}; limit + offset page', async () => {
    const { body } = await get('/v1/search?q=&limit=2&offset=1');
    expect(body.total).toBe(expected.names.length);
    expect(body.items.map((i: { n: string }) => i.n)).toEqual(expected.searches['']!.slice(1, 3));
    expect(Object.keys(body.items[0]).sort()).toEqual(['c', 'g', 'n', 't']);
    const { body: b2 } = await get('/v1/search?q=bell');
    expect(b2.items[0]).toEqual({ n: 'bell', t: 'Bell', c: 'notifications', g: 'notification alert alarm reminder', m: 'wiggle' });
  });
  it('collection filter', async () => {
    const { body } = await get('/v1/search?collection=notifications');
    expect(body.items.every((i: { c: string }) => i.c === 'notifications')).toBe(true);
    expect(body.items.map((i: { n: string }) => i.n)).toContain('bell');
    const { body: none } = await get('/v1/search?collection=nope');
    expect(none).toEqual({ total: 0, items: [] });
  });
  it('limit is capped at 500, bad params rejected', async () => {
    expect((await call('/v1/search?limit=9999')).status).toBe(200);
    expect((await call('/v1/search?limit=abc')).status).toBe(400);
    expect((await call('/v1/search?offset=-1')).status).toBe(400);
    expect((await call('/v1/search?collection=Bad!')).status).toBe(400);
  });
});

describe('illustrations + hairline', () => {
  it('/v1/illustrations/templates', async () => {
    const names = Object.keys(expected.templates);
    const { body } = await get(`/v1/illustrations/templates?names=${names.join(',')},unknown-one`);
    // live figures store Stroke only; their Fill / Duotone are drawn in the browser
    const want = Object.fromEntries(Object.entries(expected.templates).map(([n, t]) => [n, { ...t, fill: 'derive', duotone: 'derive' }]));
    expect(body).toEqual(want);
  });
  it('/v1/hairline/figures', async () => {
    const { body } = await get('/v1/hairline/figures?names=petscale,magnet,nope');
    expect(body).toEqual(expected.figures);
  });
  it('/v1/hairline/kernel is javascript', async () => {
    const res = await call('/v1/hairline/kernel');
    expect(res.headers.get('content-type')).toBe('application/javascript; charset=utf-8');
    expect(await res.text()).toBe(expected.kernel);
  });
  it('templates cap at 100 names', async () => {
    const names = Array.from({ length: 101 }, (_, i) => `x${i}`).join(',');
    expect((await call(`/v1/illustrations/templates?names=${names}`)).status).toBe(400);
  });
});

describe('http behaviour', () => {
  it('OPTIONS preflight', async () => {
    const res = await call('/v1/icons/svg', { method: 'OPTIONS' });
    expect(res.status).toBe(204);
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    expect(res.headers.get('access-control-allow-methods')).toContain('GET');
  });
  it('cache-control depends on v', async () => {
    expect((await call('/v1/categories')).headers.get('cache-control')).toBe('public, max-age=300, s-maxage=31536000');
    expect((await call(`/v1/categories?v=${V}`)).headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
    expect((await call('/v1/categories?v=old-1')).headers.get('cache-control')).toBe('public, max-age=60');
  });
  it('ETag / If-None-Match -> 304', async () => {
    const res = await call('/v1/categories', { headers: { 'If-None-Match': `W/"${V}-2"` } });
    expect(res.status).toBe(304);
    expect(res.headers.get('etag')).toBe(`"${V}-2"`);
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
  });
  it('edge cache hit serves identical body', async () => {
    const a = await call('/v1/icons/svg?names=home,bell&style=fill');
    const b = await call('/v1/icons/svg?style=fill&names=home,bell&v=' + V);
    expect(await b.text()).toBe(await a.text());
  });
  it('HEAD has no body; POST is 405; unknown path 404 with CORS', async () => {
    const head = await call('/v1/categories', { method: 'HEAD' });
    expect(head.status).toBe(200);
    expect(await head.text()).toBe('');
    const post = await call('/v1/categories', { method: 'POST' });
    expect(post.status).toBe(405);
    const nf = await call('/v1/nope');
    expect(nf.status).toBe(404);
    expect(nf.headers.get('access-control-allow-origin')).toBe('*');
    expect(await nf.json()).toEqual({ error: 'not found' });
  });
});

// Per-isolate memoisation. Only resolved plain values are shared between requests (never
// promises or streams, which belong to the request that created them).
import { HttpError } from './http';
import type { BatchDates } from './access';

type ApiEnv = { DB: D1Database; ASSETS: R2Bucket };

const VERSION_TTL_MS = 30_000;
let current: { version: string; at: number } | null = null;

/** Current data version: R2 current.json (flipped last by the importer), falling back to D1 meta. */
export async function currentVersion(env: ApiEnv): Promise<string> {
  const now = Date.now();
  if (current && now - current.at < VERSION_TTL_MS) return current.version;
  let version: string | undefined;
  const obj = await env.ASSETS.get('current.json');
  if (obj) {
    try {
      version = ((await obj.json()) as { version?: string }).version;
    } catch {
      version = undefined;
    }
  }
  if (!version) version = (await metaValue<string>(env, 'version')) ?? undefined;
  if (!version || typeof version !== 'string') throw new HttpError(503, 'no data version published yet');
  current = { version, at: now };
  return version;
}

/** One meta row, JSON-decoded (meta values are JSON). */
export async function metaValue<T>(env: ApiEnv, key: string): Promise<T | null> {
  const raw = await env.DB.prepare('SELECT value FROM meta WHERE key = ?').bind(key).first<string>('value');
  if (raw == null) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return raw as T; // tolerate a raw (non-JSON) string value
  }
}

/** Memoise a value per data version (one version kept at a time). */
function perVersion<T>(load: (env: ApiEnv, version: string) => Promise<T>) {
  let memo: { version: string; value: T } | null = null;
  return async (env: ApiEnv, version: string): Promise<T> => {
    if (memo && memo.version === version) return memo.value;
    const value = await load(env, version);
    memo = { version, value };
    return value;
  };
}

export const getAttrs = perVersion(async (env) => {
  const attrs = await metaValue<string[]>(env, 'attrs');
  if (!Array.isArray(attrs)) throw new HttpError(503, 'meta.attrs missing');
  return attrs;
});

export type IndexIcon = { n: string; t: string; c: string; g: string; m?: string; b?: number; mi?: number };
export type SearchData = { icons: IndexIcon[]; catTitles: Map<string, string>; byCategory: Map<string, IndexIcon[]> };

/** The icon list from the index snapshot, parsed once per isolate per version (for /v1/search). */
export const getSearchData = perVersion(async (env, version): Promise<SearchData> => {
  const obj = await env.ASSETS.get(`v/${version}/index.json`);
  if (!obj) throw new HttpError(503, `snapshot v/${version}/index.json missing`);
  const index = (await obj.json()) as { icons: IndexIcon[]; categories: { id: string; title: string }[] };
  const catTitles = new Map(index.categories.map((c) => [c.id, c.title]));
  const byCategory = new Map<string, IndexIcon[]>();
  for (const i of index.icons) {
    let list = byCategory.get(i.c);
    if (!list) byCategory.set(i.c, (list = []));
    list.push(i);
  }
  return { icons: index.icons, catTitles, byCategory };
});

/** Batch number → release date (meta.batchDate), for the Pro batch window (access.ts). */
export const getBatchDates = perVersion(async (env) => (await metaValue<BatchDates>(env, 'batchDate')) ?? {});

/** Names of the free illustrations (illustrations.free = 1). */
export const getFreeIllustrations = perVersion(async (env) => {
  const { results } = await env.DB.prepare('SELECT n FROM illustrations WHERE free = 1').all<{ n: string }>();
  return new Set(results.map((r) => r.n));
});

/** Test hook: forget memoised state. */
export function resetState() {
  current = null;
}

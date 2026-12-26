// Client-side data access: the ollo API (same origin on the site) or the legacy static files.
import { animateSvg } from '@library/build/src/motion.mjs';
import { hairlineStyles } from './hairline-styles';
import { FIGMA_SITE, IN_FIGMA, figmaAuthHeaders, figmaTokenReady } from './figma';
export { hairlineStyles };

export type IconStyle = 'light' | 'regular' | 'bold' | 'duotone' | 'fill';
export const ICON_STYLES: { id: IconStyle; label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'regular', label: 'Regular' },
  { id: 'bold', label: 'Bold' },
  { id: 'fill', label: 'Fill' },
  { id: 'duotone', label: 'Duotone' },
];
export const ICON_SIZES = [16, 20, 24, 32] as const;

export type IconEntry = {
  n: string;
  t: string;
  c: string;
  g: string;
  /** animated (derived on load from mi) */
  a: 0 | 1;
  m?: 'pop' | 'draw' | 'wiggle' | 'pulse';
  b?: number;
  /** data chunk holding this icon's paths */
  k: number;
  /** index into motion.json */
  mi?: number;
};
export type Category = { id: string; title: string; count: number };
export type MotionSpec = { duration: number; loop?: boolean; tracks: unknown[] };
export type Index = {
  total: number;
  categories: Category[];
  icons: IconEntry[];
  /** Newest icon batch number (0 without git history) and batch → date. */
  latest: number;
  batchDate: Record<string, string>;
  /** Shared path attribute strings referenced by the chunk files. */
  attrs: string[];
  chunks: number;
  tokens: {
    icon: { opticalStroke: Record<string, number | string> };
    illustration: { primary: string; secondary: string; background: string; ink: string };
  };
};
export type IllustrationType = 'stroke' | 'fill' | 'duotone';
export type Illustration = {
  n: string;
  t: string;
  c: string;
  g: string;
  types: Partial<Record<IllustrationType, string>>;
  motion: MotionSpec | null;
  /** 1 when the illustration also runs live (Interactive and Scroll views). */
  live?: 1;
  /** Creation order of the live figures (higher = newer); absent on the older samples. */
  a?: number;
  /** 1 = free in every type, still and live; every other illustration needs Pro. */
  f?: 1;
};

/* Two data sources:
   - API mode (default): the ollo API Worker (docs/backend/ARCHITECTURE.md). Slim lists up front,
     heavy payloads (icon SVGs, illustration templates, Hairline figures) per item, on demand.
   - Legacy static mode: when window.__OLLO__.data is set (the published preview page, the Figma
     plugin), the static JSON written by scripts/build-data.mjs is read from there, as before. */
type OlloGlobal = { data?: string; api?: string; figma?: boolean };
const OLLO = typeof window !== 'undefined' ? (window as unknown as { __OLLO__?: OlloGlobal }).__OLLO__ : undefined;
/** The deployed API Worker; NEXT_PUBLIC_OLLO_API or window.__OLLO__.api override it. */
export const DEFAULT_API = 'https://ollo-api.resentric.workers.dev';
/** Static data folder (legacy mode only). */
const DATA = OLLO?.data || '/data/';
/** True when reading the static files instead of the API. */
export const STATIC_DATA = !!OLLO?.data;
function envApi(): string | undefined {
  // Next inlines this at build time; other bundles (preview page, Figma plugin) have no `process`
  try {
    return process.env.NEXT_PUBLIC_OLLO_API || undefined;
  } catch {
    return undefined;
  }
}
/** On the site the API runs on the same origin (/api/v1, with the visitor's plan applied); the
 *  Figma plugin and next dev (no Worker) use the public API Worker. */
function siteApi(): string | undefined {
  if (typeof location === 'undefined' || OLLO?.figma) return undefined;
  return /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && location.port === '3100' ? undefined : '/api';
}
export const API = (OLLO?.api ?? envApi() ?? (IN_FIGMA ? `${FIGMA_SITE}/api` : siteApi()) ?? DEFAULT_API).replace(/\/+$/, '');

/** A raster preview the API sent instead of vectors (the visitor's plan doesn't include it). */
export const isPreviewSvg = (svg: string | null | undefined) => !!svg && svg.includes('data-ollo-preview');

const cache = new Map<string, Promise<unknown>>();
async function get(url: string) {
  // in the plugin, wait for the saved sign-in so the first answers already carry the user's plan
  if (IN_FIGMA) await figmaTokenReady;
  return fetch(url, IN_FIGMA ? { headers: figmaAuthHeaders() } : undefined).then((r) => {
    if (!r.ok) throw new Error(`${url}: ${r.status}`);
    return r;
  });
}
function load<T>(url: string): Promise<T> {
  if (!cache.has(url)) {
    const p = get(url).then((r) => r.json());
    // a failed request may be retried later
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return cache.get(url) as Promise<T>;
}
/** Text resource (the Hairline kernel), cached like load(). */
export function loadText(url: string): Promise<string> {
  if (!cache.has(url)) {
    const p = get(url).then((r) => r.text());
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return cache.get(url) as Promise<string>;
}
/** Uncached JSON GET (per-item batches; the callers keep their own caches). */
export const fetchJson = <T,>(url: string): Promise<T> => get(url).then((r) => r.json() as Promise<T>);

/** Splits a list into runs of at most n. */
const runs = <T,>(list: T[], n: number) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));

/** Memoised promise that forgets a failure, so the next call retries (network blip, API deploy). */
function retryable<T>(p: Promise<T>, reset: () => void): Promise<T> {
  p.catch(reset);
  return p;
}

let indexPromise: Promise<Index> | null = null;
export const loadIndex = () =>
  (indexPromise ??= retryable(
    load<Index>(STATIC_DATA ? `${DATA}index.json` : `${API}/v1/index`).then((d) => {
      for (const i of d.icons) {
        i.a = i.mi === undefined ? 0 : 1;
        // API entries carry no chunk number (paths come per icon)
        if (i.k === undefined) i.k = 0;
      }
      d.chunks ??= 0;
      return d;
    }),
    () => (indexPromise = null),
  ));

/* Icon paths live in chunk files (scripts/build-data.mjs): o<k>.json holds the shared paths and
   the light/regular/bold/duotone path lists, f<k>.json the fill paths. Only the chunks of the
   icons on screen are fetched. */
type PathRef = [number | string, number];
type OutlineChunk = Record<string, { d?: string[]; s?: Partial<Record<IconStyle, PathRef[]>>; x?: Partial<Record<IconStyle, string>> }>;
type FillChunk = Record<string, [string, number][] | string>;
const SVG_OPEN = '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">';
const rendered = new Map<string, string>(); // `${style}:${name}` -> svg

/* The first screen of data the Worker put into the page (worker/pages.ts): it paints before any
   API call. Plan-independent only (Regular SVGs, free Stroke templates). */
type Ssr = {
  page?: { path: string; title: string };
  category?: { id: string; title: string };
  summary?: Summary;
  icons?: { style: IconStyle; collection?: string; items: Omit<IconEntry, 'a' | 'k'>[]; svg: Record<string, string> };
  illustrations?: Illustration[];
};
const SSR: Ssr = (() => {
  try {
    const el = typeof document === 'undefined' ? null : document.getElementById('ollo-ssr');
    return el ? (JSON.parse(el.textContent || '{}') as Ssr) : {};
  } catch {
    return {};
  }
})();
if (SSR.icons) for (const [n, svg] of Object.entries(SSR.icons.svg)) rendered.set(`${SSR.icons.style}:${n}`, svg);
let ssrIconList: IconEntry[] | null = null;
/** The title the Worker gave this address (worker/pages.ts), if the page was loaded on it. */
export const ssrTitle = (path: string) => (SSR.page?.path === path ? SSR.page.title : null);
/** A category's shown name, from the page itself, until the index arrives. */
export const ssrCategoryTitle = (id: string) => (SSR.category?.id === id ? SSR.category.title : null);
/** The first page of "All icons" or one category, Most popular, from the page itself, until the index arrives. */
export function ssrIcons(collection = 'all'): IconEntry[] | null {
  if (!SSR.icons || (SSR.icons.collection ?? 'all') !== collection) return null;
  return (ssrIconList ??= SSR.icons.items.map((i) => ({ ...i, a: i.mi === undefined ? 0 : 1, k: 0 }) as IconEntry));
}
/** The first illustrations (with free Stroke templates) from the page itself, until the list arrives. */
export function ssrIllustrations(): Illustration[] | null {
  if (!SSR.illustrations?.length) return null;
  for (const it of SSR.illustrations) for (const t of Object.keys(it.types)) tplDone.add(`${it.n}:${t}`);
  return SSR.illustrations;
}

function decode(name: string, style: IconStyle, attrs: string[], o: OutlineChunk, f: FillChunk | null) {
  if (style === 'fill') {
    const v = f?.[name];
    if (v == null) return undefined;
    if (typeof v === 'string') return v;
    return SVG_OPEN + v.map(([d, a]) => `<path d="${d}"${attrs[a]}/>`).join('') + '</svg>';
  }
  const rec = o[name];
  if (!rec) return undefined;
  if (rec.x?.[style]) return rec.x[style];
  const list = rec.s?.[style];
  if (!list) return undefined;
  return SVG_OPEN + list.map(([p, a]) => `<path d="${typeof p === 'number' ? rec.d![p] : p}"${attrs[a]}/>`).join('') + '</svg>';
}

/* API mode: SVGs come per icon from /v1/icons/svg (decoded server-side exactly like decode()).
   `pending` holds the in-flight request of each `${style}:${name}` so concurrent callers share it. */
const pending = new Map<string, Promise<void>>();
const SVG_BATCH = 200;
async function loadIconsApi(icons: IconEntry[], style: IconStyle): Promise<Record<string, string>> {
  const want = [...new Set(icons.map((i) => i.n))];
  const missing = want.filter((n) => !rendered.has(`${style}:${n}`) && !pending.has(`${style}:${n}`)).sort();
  for (const names of runs(missing, SVG_BATCH)) {
    const req = fetchJson<Record<string, string>>(`${API}/v1/icons/svg?style=${style}&names=${names.map(encodeURIComponent).join(',')}`).then(
      (got) => {
        for (const [n, svg] of Object.entries(got)) if (svg) rendered.set(`${style}:${n}`, svg);
      },
    );
    const done = req.finally(() => {
      for (const n of names) pending.delete(`${style}:${n}`);
    });
    for (const n of names) pending.set(`${style}:${n}`, done);
  }
  const waits = new Set(want.map((n) => pending.get(`${style}:${n}`)).filter(Boolean) as Promise<void>[]);
  await Promise.all(waits);
  const out: Record<string, string> = {};
  for (const n of want) {
    const svg = rendered.get(`${style}:${n}`);
    if (svg) out[n] = svg;
  }
  return out;
}

/** SVGs by icon name (API mode needs no index entry, only the name). */
export async function loadIconsByName(names: string[], style: IconStyle): Promise<Record<string, string>> {
  if (!STATIC_DATA) return loadIconsApi(names.map((n) => ({ n }) as IconEntry), style);
  const byName = new Map((await loadIndex()).icons.map((i) => [i.n, i]));
  return loadIcons(names.map((n) => byName.get(n)).filter(Boolean) as IconEntry[], style);
}

/** SVGs of the given icons in one style; fetches only the chunks (static) or icons (API) on screen. */
export async function loadIcons(icons: IconEntry[], style: IconStyle): Promise<Record<string, string>> {
  if (!STATIC_DATA) return loadIconsApi(icons, style);
  const index = await loadIndex();
  const chunks = [...new Set(icons.map((i) => i.k))];
  const kind = style === 'fill' ? 'f' : 'o';
  const loaded = new Map(
    await Promise.all(chunks.map(async (k) => [k, await load<OutlineChunk | FillChunk>(`${DATA}icons/${kind}${k}.json`)] as const)),
  );
  const out: Record<string, string> = {};
  for (const i of icons) {
    const key = `${style}:${i.n}`;
    let svg = rendered.get(key);
    if (svg === undefined) {
      const c = loaded.get(i.k);
      svg = c && (style === 'fill' ? decode(i.n, style, index.attrs, {}, c as FillChunk) : decode(i.n, style, index.attrs, c as OutlineChunk, null));
      if (svg) rendered.set(key, svg);
    }
    if (svg) out[i.n] = svg;
  }
  return out;
}

/** Motion spec per icon name (59k icons share a few hundred recipes in motion.json). */
let motionPromise: Promise<Record<string, MotionSpec>> | null = null;
export const loadMotion = () =>
  (motionPromise ??= retryable(
    Promise.all([loadIndex(), load<MotionSpec[]>(STATIC_DATA ? `${DATA}motion.json` : `${API}/v1/motion`)]).then(([index, table]) => {
      const out: Record<string, MotionSpec> = {};
      for (const i of index.icons) if (i.mi !== undefined) out[i.n] = table[i.mi];
      return out;
    }),
    () => (motionPromise = null),
  ));
/** Motion specs of just these icons (marketing pages): API mode asks /v1/icons/motion instead of
 *  pulling the whole index; the static build reads the full table as before. */
const motionFor = new Map<string, Promise<Record<string, MotionSpec>>>();
export function loadMotionFor(names: string[]): Promise<Record<string, MotionSpec>> {
  if (STATIC_DATA) return loadMotion();
  const key = [...new Set(names)].sort().join(',');
  if (!key) return Promise.resolve({});
  if (!motionFor.has(key)) {
    const p = Promise.all(
      runs(key.split(','), SVG_BATCH).map((part) => fetchJson<Record<string, MotionSpec>>(`${API}/v1/icons/motion?names=${part.join(',')}`)),
    ).then((parts) => Object.assign({}, ...parts) as Record<string, MotionSpec>);
    p.catch(() => motionFor.delete(key));
    motionFor.set(key, p);
  }
  return motionFor.get(key)!;
}

/** Headline numbers for the landing page without the 1.3 MB index (API mode). */
export type Summary = { total: number; latest: number; latestCount: number };
let summaryPromise: Promise<Summary> | null = null;
export const loadSummary = () =>
  (summaryPromise ??= retryable(
    STATIC_DATA
      ? loadIndex().then((d) => ({ total: d.total, latest: d.latest, latestCount: d.icons.filter((i) => i.b === d.latest).length }))
      : SSR.summary
        ? Promise.resolve(SSR.summary)
        : load<Summary>(`${API}/v1/summary`),
    () => (summaryPromise = null),
  ));

/** Stroke → derived Fill and Duotone for live figures, as the list has always done. */
function completeTypes(it: Illustration) {
  if (it.live && it.types.stroke && !it.types.fill) Object.assign(it.types, hairlineStyles(it.types.stroke));
}
let illPromise: Promise<Illustration[]> | null = null;
/** Every illustration's meta (n, t, c, g, live, a, motion). In API mode `types` starts empty and is
 *  filled per item by loadIllustrationTemplates; the static files carry the templates inline. */
export const loadIllustrations = () =>
  (illPromise ??= retryable(STATIC_DATA
    ? load<Illustration[] | { parts: number }>(`${DATA}illustrations.json`).then(async (d) => {
        // The preview build splits the list into ill/i<k>.json parts (each upload has a size cap).
        const items = Array.isArray(d)
          ? d
          : (await Promise.all(Array.from({ length: d.parts }, (_, k) => load<Illustration[]>(`${DATA}ill/i${k}.json`)))).flat();
        for (const it of items) {
          completeTypes(it);
          for (const t of ILL_TYPES) tplDone.add(`${it.n}:${t}`);
        }
        return items;
      })
    : load<Illustration[]>(`${API}/v1/illustrations`).then((items) => {
        // templates the page already carried (free Stroke) are kept, not asked for again
        const early = new Map((SSR.illustrations ?? []).map((it) => [it.n, it.types]));
        for (const it of items) {
          it.types ??= {};
          const t = early.get(it.n);
          if (t) for (const [k, v] of Object.entries(t)) if (v) (it.types[k as IllustrationType] = v), tplDone.add(`${it.n}:${k}`);
        }
        return items;
      }), () => (illPromise = null)));

/* Illustration templates (API mode), per illustration and per type, filled into the cached list's
   own objects. The grid asks only for the type it shows; the download panel for all three.
   Requests made in the same tick are merged (≤ 48 names each); each name:type is asked once. */
const ILL_TYPES: IllustrationType[] = ['stroke', 'fill', 'duotone'];
const tplDone = new Set<string>(); // "name:type"
const tplPending = new Map<string, Promise<void>>();
const tplQueues = new Map<string, { names: Set<string>; flush: Promise<void> }>();
const TPL_BATCH = 48;
/** True once the item's templates for these types are in `item.types`. */
export const hasTemplates = (it: Illustration, types: IllustrationType[] = ILL_TYPES) =>
  types.every((t) => tplDone.has(`${it.n}:${t}`) || (STATIC_DATA && !!it.types?.[t]));
export async function loadIllustrationTemplates(names: string[], types: IllustrationType[] = ILL_TYPES): Promise<void> {
  const list = await loadIllustrations();
  if (STATIC_DATA) return;
  const byName = new Map(list.map((it) => [it.n, it]));
  const key = [...types].sort().join(',');
  const waits = new Set<Promise<void>>();
  for (const n of names) {
    if (!byName.has(n)) continue;
    const missing = types.filter((t) => !tplDone.has(`${n}:${t}`));
    if (!missing.length) continue;
    const pending = missing.map((t) => tplPending.get(`${n}:${t}`));
    if (pending.every(Boolean)) {
      pending.forEach((p) => waits.add(p!));
      continue;
    }
    let q = tplQueues.get(key);
    if (!q) {
      const nq = { names: new Set<string>(), flush: Promise.resolve() };
      nq.flush = new Promise<void>((r) => setTimeout(r, 0)).then(async () => {
        tplQueues.delete(key);
        await Promise.all(
          runs([...nq.names].sort(), TPL_BATCH).map(async (batch) => {
            try {
              const got = await fetchJson<Record<string, Partial<Record<IllustrationType, string>>>>(
                `${API}/v1/illustrations/templates?types=${key}&names=${batch.map(encodeURIComponent).join(',')}`,
              );
              for (const n of batch) {
                const it = byName.get(n), t = got[n];
                if (!it || !t) continue;
                if (t.stroke) it.types.stroke = t.stroke;
                for (const k of types) {
                  const v = t[k];
                  // "derive": a live figure's Fill / Duotone, open to this visitor, drawn here from its Stroke
                  if (v === 'derive') {
                    if (it.types.stroke) it.types[k] = hairlineStyles(it.types.stroke)[k as 'fill' | 'duotone'];
                  } else if (v) it.types[k] = v;
                  tplDone.add(`${n}:${k}`);
                }
              }
            } catch (e) {
              console.warn('ollo: illustration templates', e); // left unloaded; asked again on next use
            } finally {
              for (const n of batch) for (const t of types) tplPending.delete(`${n}:${t}`);
            }
          }),
        );
      });
      q = nq;
      tplQueues.set(key, q);
    }
    q.names.add(n);
    for (const t of types) tplPending.set(`${n}:${t}`, q.flush);
    waits.add(q.flush);
  }
  await Promise.all(waits);
}

/** The live illustrations' engine (the Hairline kernel) and each figure's code (static mode). */
export const loadHairline = () => load<{ kernel: string; figures: Record<string, { code: string }> }>(`${DATA}hairline.json`);

/* Plan epoch: bumped when the visitor's plan changes (sign in / out, upgrade), so screens fetch
   their assets again and locked previews turn into vectors (or back). */
let epoch = 0;
const epochListeners = new Set<(n: number) => void>();
export const assetEpoch = () => epoch;
export function onAssetEpoch(f: (n: number) => void) {
  epochListeners.add(f);
  return () => {
    epochListeners.delete(f);
  };
}

/** Forget every plan-dependent asset (icon SVGs, templates, figures) after the plan changes. */
export function clearAssetCache() {
  rendered.clear();
  for (const k of [...cache.keys()]) if (/\/v1\/(illustrations|hairline)/.test(k)) cache.delete(k);
  illPromise = null;
  tplDone.clear();
  epoch++;
  epochListeners.forEach((f) => f(epoch));
}

/** Relevance search (lib/search.ts). */
export { searchIcons } from './search';

const round = (n: number) => Math.round(n * 1000) / 1000;

/** Optical stroke multiplier per render size (tokens.json → icon.opticalStroke). */
export function opticalMultiplier(size: number, table: Record<string, number | string>) {
  const t = table[String(size)];
  return typeof t === 'number' ? t : Math.min(1.5, Math.max(0.75, Math.pow(24 / size, 0.55)));
}

/** Root id = the asset's name, so Figma (and other tools) name the pasted layer after it. */
export const nameSvg = (svg: string, name: string) =>
  svg.replace(/<svg([^>]*?)s+id="[^"]*"/, '<svg$1').replace('<svg', `<svg id="${name.replace(/[^a-z0-9-]/gi, '-')}"`);

/** The SVG a user gets when copying: its name, real size, real colour, optically adjusted stroke. */
export function exportIconSvg(svg: string, size: number, colour: string, table: Record<string, number | string>, name?: string) {
  const mult = opticalMultiplier(size, table);
  return (name ? nameSvg(svg, name) : svg)
    .replace('<svg', `<svg width="${size}" height="${size}"`)
    .replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${round(+w * mult)}"`)
    .replace(/currentColor/g, colour);
}

/** Self-contained animated SVG (CSS keyframes) for an icon, coloured. */
export function animatedIconSvg(svg: string, spec: MotionSpec, colour: string, size?: number) {
  const sized = size ? svg.replace('<svg', `<svg width="${size}" height="${size}"`) : svg;
  return animateSvg(sized, spec).replace(/currentColor/g, colour);
}

export const svgDataUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/** Illustration template → SVG with the chosen colours. */
export function fillIllustration(template: string, colours: Record<string, string>) {
  return template.replace(/\{\{(\w+)\}\}/g, (m, k) => colours[k] ?? m);
}

export const fmt = (n: number) => n.toLocaleString('en-US');

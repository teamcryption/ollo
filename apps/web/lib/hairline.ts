// Live illustrations: runs Hairline figures (packages/hairline-figures) inside the site's cards and popup.
// The kernel and each figure arrive as code (from the API per figure, or data/hairline.json in static
// mode) and are started once, as scripts, so a figure is exactly what its own page runs. Three ways to run one:
//   animated     it plays its own tour on a loop (a hand can still take over)
//   interactive  it answers the pointer only
//   scroll       its tour is walked by how far it has scrolled through its scroll box (the window by default)
import { API, STATIC_DATA, fetchJson, loadHairline, loadText } from './data';
import { mix } from './colour';
import { THEME_BG, THEME_INK, type IllTheme } from './illustration';

export type Stop = [number, number] | null;
export type Figure = {
  name: string;
  means: string;
  range: [number, number, number];
  tour: Stop[] | null;
  mount: (host: { stage: HTMLElement; svg: SVGSVGElement; read: { textContent: string } }, value: number) => { set: (v: number) => void; destroy: () => void };
};
export type Kernel = {
  inject: (root: Document) => void;
  mk: (tag: string, attrs: Record<string, string>, parent: Element) => Element;
  tour: (stage: HTMLElement, stops: Stop[], onStop?: (i: number) => void) => { stop: () => void };
  LAP: Stop[];
  EASE_LIFT: (t: number) => number;
  css: (lightDark: boolean) => string;
};
type W = Window & { HL?: Kernel; __hlFigs?: Record<string, Figure> };

export type LiveMode = 'animated' | 'interactive' | 'scroll';
export type LiveStyle = 'stroke' | 'fill' | 'duotone';

let ready: Promise<Record<string, Figure>> | null = null;

export function runCode(code: string) {
  const s = document.createElement('script');
  s.textContent = code;
  document.head.appendChild(s);
  s.remove();
}
/** The code as it arrived: the downloads run and ship their own copy (lib/live-export.ts). */
let kernelCode = '';
const figCode = new Map<string, string>();
function register(name: string, code: string) {
  const w = window as W;
  w.__hlFigs ??= {};
  if (w.__hlFigs[name]) return;
  // each figure in its own scope; its closing hairline({...}) call registers it
  figCode.set(name, code);
  runCode(`(() => { const hairline = (fig) => { window.__hlFigs[${JSON.stringify(name)}] = fig; };\n${code}\n})();`);
}

/** Static mode: starts the kernel and every figure from hairline.json once; resolves to the figures by name. */
function allFigures() {
  return (ready ??= loadHairline().then((data) => {
    const w = window as W;
    kernelCode = data.kernel;
    if (!w.HL) runCode(data.kernel);
    for (const [name, f] of Object.entries(data.figures)) register(name, f.code);
    w.HL!.inject(document);
    return (w.__hlFigs ??= {});
  }));
}

/* API mode: the kernel once from /v1/hairline/kernel, and only the figures being mounted from
   /v1/hairline/figures. Figures asked for in the same tick share one request (≤ 100 names). */
let kernel: Promise<void> | null = null;
const ensureKernel = () =>
  (kernel ??= loadText(`${API}/v1/hairline/kernel`).then(
    (code) => {
      const w = window as W;
      kernelCode = code;
      if (!w.HL) runCode(code);
      w.__hlFigs ??= {};
      w.HL!.inject(document);
    },
    (e) => {
      kernel = null;
      throw e;
    },
  ));
const figPending = new Map<string, Promise<void>>();
let figQueue: { names: Set<string>; flush: Promise<void> } | null = null;
const FIG_BATCH = 100;
function requestFigures(names: string[]): Promise<void> {
  const w = window as W;
  for (const n of names) {
    if (w.__hlFigs?.[n] || figPending.has(n)) continue;
    if (!figQueue) {
      const q = { names: new Set<string>(), flush: Promise.resolve() };
      q.flush = Promise.all([ensureKernel(), new Promise((r) => setTimeout(r, 0))]).then(async () => {
        figQueue = null;
        const list = [...q.names].sort();
        await Promise.all(
          Array.from({ length: Math.ceil(list.length / FIG_BATCH) }, (_, i) => list.slice(i * FIG_BATCH, i * FIG_BATCH + FIG_BATCH)).map(async (batch) => {
            try {
              const got = await fetchJson<Record<string, string>>(`${API}/v1/hairline/figures?names=${batch.map(encodeURIComponent).join(',')}`);
              for (const n of batch) if (got[n]) register(n, got[n]);
            } catch (e) {
              console.warn('ollo: hairline figures', e);
            } finally {
              for (const n of batch) figPending.delete(n);
            }
          }),
        );
      });
      // the kernel failing must not leave the names stuck as pending
      q.flush = q.flush.catch((e) => {
        figQueue = null;
        for (const n of q.names) figPending.delete(n);
        console.warn('ollo: hairline kernel', e);
      });
      figQueue = q;
    }
    figQueue.names.add(n);
    figPending.set(n, figQueue.flush);
  }
  return Promise.all(new Set(names.map((n) => figPending.get(n)).filter(Boolean) as Promise<void>[])).then(() => undefined);
}

/** Resolves to the registered figures by name. Static mode starts every figure; API mode loads
 *  `names` (default: none beyond those already loaded) and the kernel. */
export async function hairlineFigures(names: string[] = []): Promise<Record<string, Figure>> {
  if (STATIC_DATA) return allFigures();
  await ensureKernel();
  await requestFigures(names);
  return ((window as W).__hlFigs ??= {});
}

/** The engine and one figure, as code, with the kernel's stylesheet in the page. */
export async function figureSource(name: string): Promise<{ kernel: string; figure: string }> {
  await hairlineFigures([name]);
  const figure = figCode.get(name);
  if (!figure) throw new Error(`no figure ${name}`);
  return { kernel: kernelCode, figure };
}

/**
 * The kernel's palette for a style, as the CSS variables it reads (--hairline-*):
 * Stroke = ground-filled faces and ink lines at four strengths; Fill = ink faces parted by
 * ground-coloured lines; Duotone = tinted faces with ink lines. Same mixes as the still templates.
 */
export function liveStyle(style: LiveStyle, theme: IllTheme, colour: string | null, fill = 1, ground?: string | null): Record<string, string> {
  return { background: ground ?? THEME_BG[theme], ...liveVars({ style, theme, colour, fill }) };
}

/** What a live illustration is drawn with: `fill` is the Fill slider (0–1), the strength of its faces. */
export type LiveLook = { style: LiveStyle; theme: IllTheme; colour: string | null; fill?: number };

export function liveVars({ style, theme, colour, fill = 1 }: LiveLook): Record<string, string> {
  const bg = THEME_BG[theme], ink = colour ?? THEME_INK[theme];
  const faint = Math.round(fill * 255).toString(16).padStart(2, '0');
  const lines = { hi: ink, edge: mix(bg, ink, 0.5), mid: mix(bg, ink, 0.32), lo: mix(bg, ink, 0.16) };
  const p =
    style === 'fill'
      ? { plate: mix(bg, ink, fill), hi: mix(ink, bg, 0.55), edge: bg, mid: bg, lo: bg }
      : style === 'duotone'
        ? { plate: mix(bg, ink, 0.35 * fill), ...lines }
        : { plate: fill < 1 ? bg + faint : bg, ...lines };
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(p)) out[`--hairline-${k}`] = v;
  return out;
}

/** Mounts figure `name` into `stage`; null when the visitor's plan doesn't include it. `root` is the scroll box for scroll mode (default: the window). */
export async function mountLive(stage: HTMLElement, name: string, mode: LiveMode, onRead: (t: string) => void, root?: HTMLElement | null) {
  const figs = await hairlineFigures([name]);
  const fig = figs[name], HL = (window as W).HL!;
  if (!fig) return null;
  stage.setAttribute('data-hairline', fig.name);
  stage.setAttribute('role', 'img');
  stage.setAttribute('aria-label', fig.means);
  const svg = HL.mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, stage) as SVGSVGElement;
  let text = '';
  const read = { get textContent() { return text; }, set textContent(v: string) { text = String(v ?? ''); onRead(text); } };
  const handle = fig.mount({ stage, svg, read }, fig.range[1]);
  if (!text) read.textContent = 'rest';
  const lap = mode === 'animated' ? HL.tour(stage, fig.tour || HL.LAP) : null;
  const stops = (fig.tour || HL.LAP).filter(Boolean) as [number, number][];
  const me: Scroller = { stage, stops, inside: false, root: root ?? null };
  if (mode === 'scroll') { scrollers.add(me); onScroll(); }
  return () => {
    lap?.stop();
    scrollers.delete(me);
    handle.destroy();
    svg.remove();
  };
}

/* Scroll: each figure's tour is walked by how far it has moved through its scroll box. */
type Scroller = { stage: HTMLElement; stops: [number, number][]; inside: boolean; root: HTMLElement | null };
const scrollers = new Set<Scroller>();
const along = (stops: [number, number][], t: number): [number, number] => {
  if (stops.length === 1) return stops[0];
  const k = Math.min(stops.length - 1.0001, t * (stops.length - 1)), i = Math.floor(k), f = k - i;
  return [stops[i][0] + (stops[i + 1][0] - stops[i][0]) * f, stops[i][1] + (stops[i + 1][1] - stops[i][1]) * f];
};
function drive() {
  for (const s of scrollers) {
    const r = s.stage.getBoundingClientRect();
    const box = s.root?.getBoundingClientRect() ?? { top: 0, height: innerHeight };
    const t = ((box.top + box.height - r.top) / (box.height + r.height) - 0.15) / 0.7;
    if (!r.height || t < 0 || t > 1) {
      if (s.inside) { s.inside = false; s.stage.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse', pointerId: 1 })); }
      continue;
    }
    s.inside = true;
    const [x, y] = along(s.stops, t);
    s.stage.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', pointerId: 1, bubbles: true, clientX: r.left + (x / 400) * r.width, clientY: r.top + (y / 320) * r.height }));
  }
}
let queued = false;
function onScroll() { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; drive(); }); } }
if (typeof window !== 'undefined') {
  // capture: the site scrolls inside its own panes as well as the window
  addEventListener('scroll', onScroll, { passive: true, capture: true });
  addEventListener('resize', onScroll);
}
export const nudgeScroll = onScroll;

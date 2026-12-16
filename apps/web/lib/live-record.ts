// Records a live (Hairline) illustration so it can be exported. The kernel and the figure run in a
// second copy whose clock is ours: performance.now, requestAnimationFrame and timers are stepped by
// hand, so a lap of the tour records the same way every time and much faster than it plays.
//   recordLap()    one lap of the tour, frame by frame: the Animated downloads
//   recordPoses()  the settled answer at many pointer places: the Interactive and Scroll downloads
// Both give a Film: the drawing as a fixed list of shapes, each with its state in every frame.
import { pathToShapes } from '@library/build/src/motion-export.mjs';
import { loadHairline } from './data';
import { hairlineFigures, liveVars, runCode, type Figure, type Kernel, type LiveLook, type Stop } from './hairline';

export const W = 400;
export const H = 320;

export type Sub = { closed: boolean; v: number[][]; i: number[][]; o: number[][] };
/** r, g, b 0–255 and alpha 0–1 */
export type Rgba = [number, number, number, number];
export type Layer = {
  fill: boolean;
  stroke: boolean;
  width: number;
  dash: number[];
  curved: boolean;
  mask: string | null;
  /** per frame; a hidden frame keeps the nearest shape so every frame has one */
  on: boolean[];
  geo: Sub[][];
  /** per frame: false where the shape cannot be blended from the frame before (its points were regrouped) */
  joined: boolean[];
  fills: Rgba[];
  strokes: Rgba[];
};
export type Film = { layers: Layer[]; frames: number; fps: number; defs: string };

/* ------------------------------------------------------------------ the second copy */

type Env = Record<string, unknown>;
type Rec = { kernel: (...a: unknown[]) => Kernel; figs: Record<string, (...a: unknown[]) => void> };
type RecWindow = Window & { __hlRec?: Rec };
const SHADOWED = ['performance', 'requestAnimationFrame', 'cancelAnimationFrame', 'IntersectionObserver', 'matchMedia', 'setTimeout', 'clearTimeout', 'window'];

const TRAVEL = 900, DWELL = 1200, REST = 1800;

function entry([x, y]: [number, number]): [number, number] {
  const dx = x - 200, dy = y - 160;
  if (!dx && !dy) return [200, 320];
  const k = Math.min(dx ? (dx > 0 ? 200 : -200) / dx : Infinity, dy ? (dy > 0 ? 160 : -160) / dy : Infinity);
  return [200 + dx * k, 160 + dy * k];
}

async function open(name: string, look: LiveLook, reduced: boolean) {
  const data = await loadHairline();
  await hairlineFigures(); // the kernel's stylesheet
  const w = window as RecWindow;
  if (!w.__hlRec) {
    runCode(`window.__hlRec={figs:{},kernel:function(${SHADOWED.join(',')}){${data.kernel}\nreturn HL;}};`);
    const s = document.createElement('style');
    s.textContent = '[data-hl-rec] *{transition:none!important;animation:none!important}';
    document.head.appendChild(s);
  }
  const rec = w.__hlRec!;
  if (!rec.figs[name]) {
    runCode(`window.__hlRec.figs[${JSON.stringify(name)}]=function(HL,hairline,${SHADOWED.join(',')}){${data.figures[name].code}\n};`);
  }

  let now = 1000, ids = 1;
  let queue: [number, (t: number) => void][] = [];
  let timers: [number, number, () => void][] = [];
  const later = (fn: () => void, ms = 0) => (timers.push([ids, now + ms, fn]), ids++);
  const unlater = (id: number) => { timers = timers.filter((t) => t[0] !== id); };
  const env: Env = {
    performance: { now: () => now },
    requestAnimationFrame: (fn: (t: number) => void) => (queue.push([ids, fn]), ids++),
    cancelAnimationFrame: (id: number) => { queue = queue.filter((q) => q[0] !== id); },
    IntersectionObserver: class {
      constructor(private cb: (es: unknown[]) => void) {}
      observe(target: Element) { this.cb([{ target, isIntersecting: true }]); }
      unobserve() {}
      disconnect() {}
    },
    matchMedia: () => ({ matches: reduced, addEventListener() {}, removeEventListener() {} }),
    setTimeout: later,
    clearTimeout: unlater,
  };
  env.window = env;
  const args = SHADOWED.map((k) => env[k]);
  const step = (ms: number) => {
    now += ms;
    const due = timers.filter((t) => t[1] <= now);
    timers = timers.filter((t) => t[1] > now);
    for (const t of due) t[2]();
    const q = queue;
    queue = [];
    for (const [, fn] of q) fn(now);
    return queue.length > 0 || timers.length > 0;
  };

  const HL = rec.kernel(...args);
  let fig: Figure | null = null;
  rec.figs[name](HL, (f: Figure) => { fig = f; }, ...args);
  const figure = fig as Figure | null;
  if (!figure) throw new Error(`no figure ${name}`);

  const stage = document.createElement('div');
  stage.setAttribute('data-hairline', '');
  stage.setAttribute('data-hl-rec', '');
  stage.style.cssText = `position:fixed;left:-9999px;top:0;width:${W}px;height:${H}px;pointer-events:none`;
  for (const [k, v] of Object.entries(liveVars(look))) stage.style.setProperty(k, v);
  stage.getBoundingClientRect = () => new DOMRect(0, 0, W, H);
  document.body.appendChild(stage);
  const svg = HL.mk('svg', { viewBox: `0 0 ${W} ${H}` }, stage) as SVGSVGElement;
  const handle = figure.mount({ stage, svg, read: { textContent: '' } }, figure.range[1]);
  const send = (type: string, x = 0, y = 0) =>
    stage.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse', pointerId: 1, clientX: x, clientY: y }));
  return {
    stops: (figure.tour ?? HL.LAP) as Stop[],
    ease: HL.EASE_LIFT,
    svg,
    step,
    move: (x: number, y: number) => send('pointermove', x, y),
    leave: () => send('pointerleave'),
    close: () => {
      handle.destroy();
      stage.remove();
    },
  };
}

const breathe = () => new Promise<void>((r) => setTimeout(r));

/** One lap of the tour, from rest back to rest, at `fps`. */
export async function recordLap(name: string, look: LiveLook, fps = 30): Promise<Film> {
  const b = await open(name, look, false);
  try {
    const shots = shooter(b.svg);
    const tick = 1000 / 60, every = 60 / fps;
    for (let i = 0; i < 60; i++) b.step(tick);
    const stops = b.stops.some((s) => s) ? b.stops : [[200, 160] as [number, number], null];
    const walk = stops[stops.length - 1] === null ? stops : [...stops, null];
    let n = 0, at: [number, number] | null = null;
    const advance = async (ms: number, each?: (k: number) => void) => {
      const count = Math.round(ms / tick);
      for (let i = 1; i <= count; i++) {
        if (n % every === 0) shots.take();
        each?.(i / count);
        b.step(tick);
        if (++n % 60 === 0) await breathe();
      }
    };
    for (const s of walk) {
      if (!s) {
        if (at) b.leave();
        at = null;
        await advance(REST);
        continue;
      }
      const from: [number, number] = at ?? entry(s);
      await advance(TRAVEL, (k) => {
        const e = b.ease(k);
        b.move(from[0] + (s[0] - from[0]) * e, from[1] + (s[1] - from[1]) * e);
      });
      at = s;
      await advance(DWELL);
    }
    return shots.film(fps);
  } finally {
    b.close();
  }
}

export type Poses = { film: Film; cols: number; rows: number; walk: number };

/**
 * The settled drawing for every pointer place: frame 0 is rest, then a cols × rows grid over the
 * drawing (row by row), then `walk` places along the tour, start to end.
 */
export async function recordPoses(name: string, look: LiveLook, cols: number, rows: number, walk: number): Promise<Poses> {
  const b = await open(name, look, true);
  try {
    const shots = shooter(b.svg);
    const settle = () => { for (let i = 0; i < 60 && b.step(i ? 50 : 16); i++); };
    settle();
    shots.take();
    const pose = async (x: number, y: number, n: number) => {
      b.move(x, y);
      settle();
      shots.take();
      if (n % 12 === 0) await breathe();
    };
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) await pose(((c + 0.5) / cols) * W, ((r + 0.5) / rows) * H, r * cols + c);
    const stops = b.stops.filter(Boolean) as [number, number][];
    for (let i = 0; i < walk; i++) await pose(...along(stops, walk > 1 ? i / (walk - 1) : 0), i);
    return { film: shots.film(1), cols, rows, walk };
  } finally {
    b.close();
  }
}

export function along(stops: [number, number][], t: number): [number, number] {
  if (stops.length < 2) return stops[0] ?? [200, 160];
  const k = Math.min(stops.length - 1.0001, t * (stops.length - 1)), i = Math.floor(k), f = k - i;
  return [stops[i][0] + (stops[i + 1][0] - stops[i][0]) * f, stops[i][1] + (stops[i + 1][1] - stops[i][1]) * f];
}

/* ------------------------------------------------------------------ snapshots */

type Paint = { fill: Rgba | null; stroke: Rgba | null; width: number; dash: number[] };
type Snap = { el: Element; subs: Sub[]; flags: string; paint: Paint; alpha: number; mask: string | null };

const rgba = (c: string): Rgba | null => {
  if (!c || c === 'none') return null;
  const n = (c.match(/[\d.]+/g) ?? []).map(Number);
  return n.length < 3 ? null : [n[0], n[1], n[2], n[3] ?? 1];
};
const PAINT_ATTRS = ['class', 'style', 'fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'fill-opacity', 'stroke-opacity'];
const num = (el: Element, k: string) => Number(el.getAttribute(k) ?? 0);

function pathOf(el: Element): string {
  switch (el.tagName) {
    case 'path': return el.getAttribute('d') ?? '';
    case 'line': return `M${num(el, 'x1')} ${num(el, 'y1')}L${num(el, 'x2')} ${num(el, 'y2')}`;
    case 'polygon':
    case 'polyline': {
      const p = el.getAttribute('points')?.trim();
      return p ? `M${p}${el.tagName === 'polygon' ? 'Z' : ''}` : '';
    }
    case 'rect': {
      const x = num(el, 'x'), y = num(el, 'y'), w = num(el, 'width'), h = num(el, 'height');
      return `M${x} ${y}L${x + w} ${y}L${x + w} ${y + h}L${x} ${y + h}Z`;
    }
    default: {
      const cx = num(el, 'cx'), cy = num(el, 'cy');
      const rx = num(el, el.tagName === 'circle' ? 'r' : 'rx'), ry = num(el, el.tagName === 'circle' ? 'r' : 'ry');
      if (!rx || !ry) return '';
      return `M${cx - rx} ${cy}A${rx} ${ry} 0 1 1 ${cx + rx} ${cy}A${rx} ${ry} 0 1 1 ${cx - rx} ${cy}Z`;
    }
  }
}
const DRAWN = new Set(['path', 'circle', 'ellipse', 'polygon', 'polyline', 'line', 'rect']);

function shooter(svg: SVGSVGElement) {
  const paints = new Map<string, Paint>(), shapes = new Map<string, Sub[]>();
  const all: Snap[][] = [];
  const paintKey = (el: Element) => el.tagName + PAINT_ATTRS.map((a) => el.getAttribute(a) ?? '').join('|');
  const parse = (d: string) => {
    let s = shapes.get(d);
    if (!s) shapes.set(d, (s = (pathToShapes(d) as Sub[]).filter((x) => x.v.length > 1 || x.closed)));
    return s;
  };
  function walk(el: Element, key: string, moved: boolean, alpha: number, mask: string | null, out: Snap[]) {
    for (const c of Array.from(el.children)) {
      const style = (c as SVGElement).style;
      if (c.getAttribute('display') === 'none' || style.display === 'none' || c.getAttribute('visibility') === 'hidden') continue;
      const k = `${key}>${paintKey(c)}`, t = moved || c.hasAttribute('transform') || !!style.transform;
      const a = alpha * Number(style.opacity || c.getAttribute('opacity') || 1), m = c.getAttribute('mask') ?? mask;
      if (c.tagName === 'g') { walk(c, k, t, a, m, out); continue; }
      if (!DRAWN.has(c.tagName) || a <= 0) continue;
      let subs = parse(pathOf(c));
      if (!subs.length) continue;
      let p = paints.get(k);
      if (!p) {
        const cs = getComputedStyle(c);
        const fill = rgba(cs.fill), stroke = rgba(cs.stroke);
        if (fill) fill[3] *= Number(cs.fillOpacity);
        if (stroke) stroke[3] *= Number(cs.strokeOpacity);
        const dash = cs.strokeDasharray === 'none' ? [] : (cs.strokeDasharray.match(/[\d.]+/g) ?? []).map(Number);
        paints.set(k, (p = { fill, stroke, width: parseFloat(cs.strokeWidth) || 1, dash }));
      }
      if (!p.fill && !p.stroke) continue;
      if (t) {
        const q = (c as SVGGraphicsElement).getCTM();
        if (q) {
          const pt = (v: number[]) => [q.a * v[0] + q.c * v[1] + q.e, q.b * v[0] + q.d * v[1] + q.f];
          const dir = (v: number[]) => [q.a * v[0] + q.c * v[1], q.b * v[0] + q.d * v[1]];
          subs = subs.map((s) => ({ closed: s.closed, v: s.v.map(pt), i: s.i.map(dir), o: s.o.map(dir) }));
        }
      }
      out.push({ el: c, subs, flags: subs.map((s) => (s.closed ? 'z' : 'o')).join(''), paint: p, alpha: a, mask: m });
    }
  }
  return {
    take() {
      const out: Snap[] = [];
      walk(svg, '', false, 1, null, out);
      all.push(out);
    },
    film: (fps: number): Film => develop(all, fps, Array.from(svg.querySelectorAll('defs')).map((d) => d.innerHTML).join('')),
  };
}

/* ------------------------------------------------------------------ snapshots → layers */

/** Shortest list holding both `a` and `b` in order. */
function weave(a: string[], b: string[]) {
  const n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: string[] = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { out.push(a[i]); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) out.push(a[i++]);
    else out.push(b[j++]);
  }
  return out.concat(a.slice(i), b.slice(j));
}
/** Where each item of `list` sits in `seq` (first fit), or null when it does not fit in order. */
function fitIn(seq: string[], list: string[]) {
  const at: number[] = [];
  let k = 0;
  for (const id of list) {
    while (k < seq.length && seq[k] !== id) k++;
    if (k === seq.length) return null;
    at.push(k++);
  }
  return at;
}

function develop(all: Snap[][], fps: number, defs: string): Film {
  const frames = all.length;
  // A figure that remakes its nodes every frame is matched by place instead of by node.
  const nodes = new Map<Element, number>();
  for (const f of all) for (const s of f) if (!nodes.has(s.el)) nodes.set(s.el, nodes.size);
  const most = Math.max(1, ...all.map((f) => f.length)), byPlace = nodes.size > most * 3 + 40;
  const flagsOf = new Map<string, string>();
  const kinds = all.map((f) =>
    f.map((s, i) => {
      const p = s.paint;
      const id = `${byPlace ? `#${i}` : nodes.get(s.el)}:${p.fill ? 'f' : ''}${p.stroke ? `s${p.width}/${p.dash}` : ''}${s.mask ?? ''}`;
      if ((flagsOf.get(id)?.length ?? -1) < s.flags.length) flagsOf.set(id, s.flags);
      return id;
    }),
  );
  const ids = all.map((f, k) => f.map((s, i) => (flagsOf.get(kinds[k][i])!.startsWith(s.flags) ? kinds[k][i] : `${kinds[k][i]}~${s.flags}`)));

  let seq: string[] = [];
  const orders = new Map(ids.map((l) => [l.join(' '), l]));
  for (const l of [...orders.values()].sort((a, b) => b.length - a.length)) if (!fitIn(seq, l)) seq = weave(seq, l);

  const cells: (Snap | null)[][] = seq.map(() => Array<Snap | null>(frames).fill(null));
  ids.forEach((l, f) => fitIn(seq, l)!.forEach((k, i) => { cells[k][f] = all[f][i]; }));

  const layers: Layer[] = [];
  for (const row of cells) {
    const first = row.find(Boolean);
    if (!first) continue;
    const size: number[] = [];
    let curved = false;
    for (const s of row) s?.subs.forEach((x, i) => {
      size[i] = Math.max(size[i] ?? 0, x.v.length);
      curved ||= x.i.some((p) => p[0] || p[1]) || x.o.some((p) => p[0] || p[1]);
    });
    const closed = [...row].reduce<Sub[]>((m, s) => (s && s.subs.length > m.length ? s.subs : m), []).map((x) => x.closed);
    const padded = new Map<Sub[], Sub[]>();
    // every frame gets the same number of points: spare ones wait on the last point of their subpath
    const pad = (subs: Sub[]) => {
      let p = padded.get(subs);
      if (p) return p;
      p = size.map((n, i) => {
        const x = subs[i];
        if (!x) {
          const l = subs[subs.length - 1].v, end = l[l.length - 1], z = Array.from({ length: n }, () => [0, 0]);
          return { closed: closed[i], v: z.map(() => end), i: z, o: z };
        }
        if (x.v.length === n) return x;
        const more = n - x.v.length, last = x.v.length - 1, zero = Array.from({ length: more }, () => [0, 0]);
        return {
          closed: x.closed,
          v: [...x.v, ...zero.map(() => x.v[last])],
          i: [...x.i, ...zero],
          o: [...x.o.slice(0, last), [0, 0], ...zero.slice(1), x.o[last]],
        };
      });
      padded.set(subs, p);
      return p;
    };
    const L: Layer = {
      fill: !!first.paint.fill, stroke: !!first.paint.stroke, width: first.paint.width, dash: first.paint.dash, curved, mask: first.mask,
      on: [], geo: [], joined: [], fills: [], strokes: [],
    };
    let last = first, shape = '';
    row.forEach((s, f) => {
      const now = s ?? last, key = now.subs.map((x) => x.v.length).join();
      const tint = (c: Rgba | null): Rgba => (c ? [c[0], c[1], c[2], c[3] * now.alpha] : [0, 0, 0, 0]);
      L.on.push(!!s);
      L.geo.push(pad(now.subs));
      L.joined.push(f > 0 && key === shape);
      L.fills.push(tint(now.paint.fill));
      L.strokes.push(tint(now.paint.stroke));
      last = now;
      shape = key;
    });
    layers.push(L);
  }
  return { layers, frames, fps, defs };
}

/* ------------------------------------------------------------------ keyframes */

/** A key at frame `f`; `cut` = the value is held until here from the key before, then jumps. */
export type Key<T> = { f: number; v: T; cut: boolean };

const sameGeo = (a: Sub[], b: Sub[], tol: number) =>
  a === b || a.every((s, i) => s.v.every((p, j) => Math.abs(p[0] - b[i].v[j][0]) <= tol && Math.abs(p[1] - b[i].v[j][1]) <= tol));
export const lerpGeo = (a: Sub[], b: Sub[], t: number): Sub[] => {
  const m = (p: number[], q: number[]) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  return a.map((s, i) => ({ closed: s.closed, v: s.v.map((p, j) => m(p, b[i].v[j])), i: s.i.map((p, j) => m(p, b[i].i[j])), o: s.o.map((p, j) => m(p, b[i].o[j])) }));
};

/** Fewest keys whose straight-line blend stays within tolerance of every frame. */
function thin<T>(vals: T[], joined: (f: number) => boolean, near: (a: T, b: T, t: number, v: T) => boolean): Key<T>[] {
  const keys: Key<T>[] = [{ f: 0, v: vals[0], cut: false }];
  let a = 0;
  while (a < vals.length - 1) {
    if (!joined(a + 1)) {
      a++;
      keys.push({ f: a, v: vals[a], cut: true });
      continue;
    }
    let b = a + 1;
    while (b + 1 < vals.length && joined(b + 1)) {
      const n = b + 1;
      let ok = true;
      for (let k = a + 1; k < n && ok; k++) ok = near(vals[a], vals[n], (k - a) / (n - a), vals[k]);
      if (!ok) break;
      b = n;
    }
    a = b;
    keys.push({ f: a, v: vals[a], cut: false });
  }
  return keys;
}

export type Motion =
  | { kind: 'still'; geo: Sub[] }
  | { kind: 'slide'; geo: Sub[]; keys: Key<[number, number]>[] }
  | { kind: 'morph'; keys: Key<Sub[]>[] };

/**
 * How a layer moves, in as few keys as it takes. `wrap` adds the first frame again at the end so a
 * loop closes; `held` keeps every frame as its own pose, with no blending (pose films).
 */
export function motionOf(L: Layer, { wrap, held, tol = 0.1 }: { wrap: boolean; held: boolean; tol?: number }): Motion {
  const n = L.geo.length, vals = wrap ? [...L.geo, L.geo[0]] : L.geo, g0 = vals[L.on.indexOf(true)];
  if (vals.every((g) => sameGeo(g, g0, 0.02))) return { kind: 'still', geo: g0 };
  const off = vals.map((g): [number, number] => [g[0].v[0][0] - g0[0].v[0][0], g[0].v[0][1] - g0[0].v[0][1]]);
  const rigid = vals.every((g, f) => g.every((s, i) => s.v.every((p, j) =>
    Math.abs(p[0] - off[f][0] - g0[i].v[j][0]) < 0.07 && Math.abs(p[1] - off[f][1] - g0[i].v[j][1]) < 0.07)));
  // a hidden frame repeats the shape before it, so only coming back into view is a jump
  const hidden = (f: number) => !L.on[f % n];
  const shown = (f: number) => !held && (hidden(f) ? f < n : !hidden(f - 1));
  if (rigid) {
    const eq = (a: number[], b: number[]) => a[0] === b[0] && a[1] === b[1];
    return {
      kind: 'slide', geo: g0,
      keys: held ? holds(off, eq) : thin(off, shown, (a, b, t, v) => Math.abs(a[0] + (b[0] - a[0]) * t - v[0]) < tol && Math.abs(a[1] + (b[1] - a[1]) * t - v[1]) < tol),
    };
  }
  if (held) return { kind: 'morph', keys: holds(vals, (a, b) => sameGeo(a, b, 0.02)) };
  const joined = (f: number) => shown(f) && (f === n ? sameGeo(vals[n], vals[n - 1], 1) : hidden(f) || L.joined[f]);
  const near = (a: Sub[], b: Sub[], t: number, v: Sub[]) => {
    if (a === b) return a === v || sameGeo(a, v, tol);
    for (let i = 0; i < v.length; i++) {
      const p = a[i].v, q = b[i].v, r = v[i].v;
      for (let j = 0; j < r.length; j++) {
        if (Math.abs(p[j][0] + (q[j][0] - p[j][0]) * t - r[j][0]) > tol || Math.abs(p[j][1] + (q[j][1] - p[j][1]) * t - r[j][1]) > tol) return false;
      }
    }
    return true;
  };
  return { kind: 'morph', keys: thin(vals, joined, near) };
}

function holds<T>(vals: T[], eq: (a: T, b: T) => boolean): Key<T>[] {
  const keys: Key<T>[] = [{ f: 0, v: vals[0], cut: false }];
  vals.forEach((v, f) => { if (f && !eq(v, keys[keys.length - 1].v)) keys.push({ f, v, cut: true }); });
  return keys;
}

/**
 * Colour keys: a change eases over ~260 ms, like the stylesheet's transition. Pose films just cut, and
 * so does a layer that comes back into view.
 */
export function colourKeys(L: Layer, kind: 'fill' | 'stroke', fps: number, { wrap, held }: { wrap: boolean; held: boolean }): Key<Rgba>[] {
  const vals = kind === 'fill' ? L.fills : L.strokes, n = vals.length;
  const list = wrap ? [...vals, vals[0]] : vals;
  const keys = holds(list, (a, b) => a.every((x, i) => Math.abs(x - b[i]) < 0.004));
  if (held || keys.length < 2) return keys;
  const ramp = Math.max(1, Math.round(0.26 * fps)), out: Key<Rgba>[] = [keys[0]];
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i], end = keys[i + 1]?.f ?? list.length - 1, to = Math.min(end, k.f + ramp);
    if (to <= k.f || !L.on[k.f - 1] || !L.on[k.f % n]) { out.push({ ...k }); continue; }
    if (out[out.length - 1].f < k.f) out.push({ f: k.f, v: keys[i - 1].v, cut: false });
    out.push({ f: to, v: k.v, cut: false });
  }
  return out;
}

/** When a layer shows: [frame, on] at each change, starting at 0. */
export function shownKeys(L: Layer): [number, boolean][] {
  const out: [number, boolean][] = [[0, L.on[0]]];
  L.on.forEach((v, f) => { if (v !== out[out.length - 1][1]) out.push([f, v]); });
  return out;
}

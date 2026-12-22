// A recorded lap as an SVG that design tools can play AND edit. Figma keeps only some of what an
// animated SVG can say: it drops changes of path shape and of `display`, and it turns a colour change
// into colour keyframes that override any colour picked by hand. So this writer uses nothing but
//   - plain paths with one fixed colour each, and
//   - CSS keyframes on transform (translate, rotate, skewX, scale about the shape's own centre) and opacity.
// A shape that bends in a way no transform can make is drawn in a few poses, swapped by opacity.
// A shape that changes colour is drawn once per colour, faded by opacity.
import { H, W, colourKeys, type Film, type Key, type Layer, type Rgba, type Sub } from './live-record';

type P = number[];
/** x' = a·x + c·y + e, y' = b·x + d·y + f */
type Mat = [number, number, number, number, number, number];
/** translate x, y · rotate° · skewX° · scale x, y (about the shape's centre) */
type Move = [number, number, number, number, number, number];
type Pose = { base: Sub[]; centre: P; mats: Map<number, Mat> };
type Paint = { fill: Rgba | null; stroke: Rgba | null };

const deg = 180 / Math.PI;
const round = (n: number, k: number) => Math.round(n * k) / k || 0;
const r2 = (n: number) => round(n, 100);
const r3 = (n: number) => round(n, 1000);
const r4 = (n: number) => round(n, 10000);
const hex = (c: Rgba) => '#' + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

/* ------------------------------------------------------------------ geometry */

const pointsOf = (g: Sub[], curved: boolean): P[] =>
  g.flatMap((s) => (curved ? s.v.flatMap((v, i) => [v, [v[0] + s.o[i][0], v[1] + s.o[i][1]], [v[0] + s.i[i][0], v[1] + s.i[i][1]]]) : s.v));

/** The box a browser calls the fill-box: the drawn line, not its handles. */
function boxOf(g: Sub[], curved: boolean) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (x: number, y: number) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
  for (const s of g) {
    s.v.forEach((v) => add(v[0], v[1]));
    if (!curved) continue;
    const n = s.v.length;
    for (let j = 0; j < (s.closed ? n : n - 1); j++) {
      const a = s.v[j], b = s.v[(j + 1) % n], o = s.o[j], i = s.i[(j + 1) % n];
      if (!o[0] && !o[1] && !i[0] && !i[1]) continue;
      for (let k = 1; k < 16; k++) {
        const t = k / 16, u = 1 - t, p = u * u * u + 3 * u * u * t, q = 3 * u * t * t + t * t * t;
        add(a[0] * p + b[0] * q + 3 * u * u * t * o[0] + 3 * u * t * t * i[0], a[1] * p + b[1] * q + 3 * u * u * t * o[1] + 3 * u * t * t * i[1]);
      }
    }
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** The best transform from points `a` to points `b`, and how far off its worst point lands. */
function fit(a: P[], b: P[]): { m: Mat; err: number } {
  const n = a.length;
  let ax = 0, ay = 0, bx = 0, by = 0;
  for (let i = 0; i < n; i++) { ax += a[i][0]; ay += a[i][1]; bx += b[i][0]; by += b[i][1]; }
  ax /= n; ay /= n; bx /= n; by /= n;
  let xx = 0, xy = 0, yy = 0, ux = 0, uy = 0, vx = 0, vy = 0;
  for (let i = 0; i < n; i++) {
    const x = a[i][0] - ax, y = a[i][1] - ay, u = b[i][0] - bx, v = b[i][1] - by;
    xx += x * x; xy += x * y; yy += y * y;
    ux += u * x; uy += u * y; vx += v * x; vy += v * y;
  }
  const det = xx * yy - xy * xy, size = xx + yy;
  let l = [1, 0, 0, 1];
  if (det > 1e-5 * size * size && size > 1e-6) {
    l = [(ux * yy - uy * xy) / det, (vx * yy - vy * xy) / det, (uy * xx - ux * xy) / det, (vy * xx - vx * xy) / det];
  } else if (size > 1e-6) {
    // a straight line: turn it and stretch it along itself, so its thickness stays
    const from = 0.5 * Math.atan2(2 * xy, xx - yy), c = Math.cos(from), s = Math.sin(from);
    const gx = (ux * c + uy * s) / size, gy = (vx * c + vy * s) / size, k = Math.hypot(gx, gy);
    const to = k > 1e-6 ? Math.atan2(gy, gx) : from, C = Math.cos(to), S = Math.sin(to);
    l = [C * k * c + S * s, S * k * c - C * s, C * k * s - S * c, S * k * s + C * c];
  }
  const m: Mat = [l[0], l[1], l[2], l[3], bx - l[0] * ax - l[2] * ay, by - l[1] * ax - l[3] * ay];
  let err = 0;
  for (let i = 0; i < n; i++) err = Math.max(err, Math.hypot(m[0] * a[i][0] + m[2] * a[i][1] + m[4] - b[i][0], m[1] * a[i][0] + m[3] * a[i][1] + m[5] - b[i][1]));
  return { m, err };
}

/** Can this be said as rotate · skewX · scale without blowing up, and without fattening the line? */
function sound([a, b, c, d]: Mat, gentle: boolean) {
  const det = a * d - b * c, sx = Math.hypot(a, b), sum = a * a + b * b + c * c + d * d;
  if (sx < 0.02 || Math.abs(det) / sx < 0.02 || Math.abs((a * c + b * d) / det) > 4) return false;
  if (!gentle) return true;
  const root = Math.sqrt(Math.max(0, sum * sum - 4 * det * det));
  return Math.sqrt((sum + root) / 2) < 1.5 && Math.sqrt(Math.max(0, (sum - root) / 2)) > 0.6;
}

/** The fewest drawings that, moved by transforms, pass through every visible frame. */
function posesOf(geo: Sub[][], on: boolean[], curved: boolean, stroked: boolean): Pose[] {
  const frames = geo.map((_, f) => f).filter((f) => on[f]);
  const shapes = [...new Set(frames.map((f) => geo[f]))];
  const pts = new Map(shapes.map((g) => [g, pointsOf(g, curved)]));
  const cover = (ref: Sub[], left: Sub[][], tol: number, gentle: boolean) => {
    const a = pts.get(ref)!, hit = new Map<Sub[], Mat>();
    for (const g of left) {
      if (g === ref) { hit.set(g, [1, 0, 0, 1, 0, 0]); continue; }
      const { m, err } = fit(a, pts.get(g)!);
      if (err <= tol && sound(m, gentle)) hit.set(g, m);
    }
    return hit;
  };
  const size = (g: Sub[]) => { const b = boxOf(g, curved); return b.w * b.h + b.w + b.h; };
  // how far off a point may land, whether lines must keep their thickness, and how many drawings that may take
  const tries: [number, boolean, number][] = [[0.5, true, 8], [0.9, true, 10], [0.9, false, 10], [1.6, false, 14], [2.5, false, 30], [3.5, false, 60], [3.5, false, Infinity]];
  for (const [tol, gentle, most] of tries) {
    const picked: [Sub[], Map<Sub[], Mat>][] = [];
    let left = shapes;
    while (left.length && picked.length < most) {
      let best: [Sub[], Map<Sub[], Mat>] | null = null;
      // the first frame is what a still view shows, so it is always drawn exactly
      const refs = picked.length || !on[0] ? [left[0], left[left.length >> 1], left.reduce((a, b) => (size(b) > size(a) ? b : a))] : [geo[0]];
      for (const ref of new Set(refs)) {
        const hit = cover(ref, left, tol, gentle && stroked);
        if (!best || hit.size > best[1].size) best = [ref, hit];
      }
      const taken = best![1];
      picked.push(best!);
      left = left.filter((g) => !taken.has(g));
    }
    if (left.length) continue;
    const poses = picked.map(([base]): Pose => {
      const b = boxOf(base, curved);
      return { base, centre: [b.x + b.w / 2, b.y + b.h / 2], mats: new Map() };
    });
    // each frame goes to the drawing in use if it still fits, else to the first that does
    let cur = 0;
    for (const f of frames) {
      const g = geo[f];
      if (!picked[cur][1].has(g)) cur = picked.findIndex((p) => p[1].has(g));
      if (cur < 0) cur = 0;
      poses[cur].mats.set(f, picked[cur][1].get(g) ?? [1, 0, 0, 1, 0, 0]);
    }
    return poses.filter((p) => p.mats.size);
  }
  return [];
}

/* ------------------------------------------------------------------ keyframes */

const moveOf = ([a, b, c, d, e, f]: Mat, [cx, cy]: P, before?: Move): Move => {
  let turn = Math.atan2(b, a) * deg;
  if (before) turn += 360 * Math.round((before[2] - turn) / 360);
  const sx = Math.hypot(a, b), sy = (a * d - b * c) / sx, lean = Math.atan((a * c + b * d) / sx / sy) * deg;
  return [a * cx + c * cy + e - cx, b * cx + d * cy + f - cy, turn, lean, sx, sy];
};
const place = ([tx, ty, turn, lean, sx, sy]: Move, [x, y]: P): P => {
  const c = Math.cos(turn / deg), s = Math.sin(turn / deg), u = sx * x + Math.tan(lean / deg) * sy * y, v = sy * y;
  return [c * u - s * v + tx, s * u + c * v + ty];
};
const mix = (a: Move, b: Move, t: number) => a.map((v, i) => v + (b[i] - v) * t) as Move;

type Stamp<T> = { t: number; v: T };

/** Fewest keys along one unbroken run of frames. */
function thin<T>(run: Stamp<T>[], near: (a: T, b: T, t: number, v: T) => boolean): Stamp<T>[] {
  const out = [run[0]];
  let a = 0;
  while (a < run.length - 1) {
    let b = a + 1;
    while (b + 1 < run.length) {
      const n = b + 1;
      let ok = true;
      for (let k = a + 1; k < n && ok; k++) ok = near(run[a].v, run[n].v, (run[k].t - run[a].t) / (run[n].t - run[a].t), run[k].v);
      if (!ok) break;
      b = n;
    }
    a = b;
    out.push(run[a]);
  }
  return out;
}

const SNAP = 0.04; // of a frame: two keys this close read as a jump

/** The path of one drawing over the lap: a still spot between its turns on screen. */
function moves(pose: Pose, curved: boolean, frames: number): Stamp<Move>[] {
  const b = boxOf(pose.base, curved), w = b.w / 2, h = b.h / 2;
  const corners = [[-w, -h], [w, -h], [w, h], [-w, h]];
  const near = (p: Move, q: Move, t: number, v: Move) => {
    const m = mix(p, q, t);
    return corners.every((c) => { const x = place(m, c), y = place(v, c); return Math.hypot(x[0] - y[0], x[1] - y[1]) < 0.15; });
  };
  const list = [...pose.mats.keys()].sort((x, y) => x - y), out: Stamp<Move>[] = [];
  let run: Stamp<Move>[] = [], last: Move | undefined;
  const close = () => {
    const end = run[run.length - 1];
    if (end.t < frames) run.push({ t: end.t + 1 - SNAP, v: end.v });
    out.push(...thin(run, near));
    run = [];
  };
  for (const f of list) {
    if (run.length && run[run.length - 1].t !== f - 1) close();
    last = moveOf(pose.mats.get(f)!, pose.centre, last);
    run.push({ t: f, v: last });
  }
  const first = pose.mats.get(0);
  if (run[run.length - 1].t === frames - 1 && first) run.push({ t: frames, v: moveOf(first, pose.centre, last) });
  close();
  return out;
}

/** Opacity keys: fades are lines, anything sudden is a jump. */
function fades(vals: number[]): Stamp<number>[] {
  const n = vals.length, all = [...vals, vals[0]], out: Stamp<number>[] = [];
  let run: Stamp<number>[] = [];
  const near = (a: number, b: number, t: number, v: number) => Math.abs(a + (b - a) * t - v) < 0.01;
  all.forEach((v, f) => {
    if (f && Math.abs(v - all[f - 1]) > 0.2) {
      run.push({ t: f - SNAP, v: all[f - 1] });
      out.push(...thin(run, near));
      run = [];
    }
    if (f <= n) run.push({ t: f, v });
  });
  return out.concat(thin(run, near));
}

/* ------------------------------------------------------------------ colour */

function perFrame(keys: Key<Rgba>[], n: number): Rgba[] {
  const out: Rgba[] = [];
  for (let f = 0, k = 0; f < n; f++) {
    while (k + 1 < keys.length && keys[k + 1].f <= f) k++;
    const a = keys[k], b = keys[k + 1], t = b && !b.cut ? (f - a.f) / (b.f - a.f) : 0;
    out.push(b ? (a.v.map((v, i) => v + (b.v[i] - v) * t) as Rgba) : a.v);
  }
  return out;
}

type Tint = { paint: Paint; show: number[] };

/** One entry per colour the layer takes, with how strongly it shows in each frame. Null: too many to list. */
function tintsOf(L: Layer, fps: number, most: number): Tint[] | null {
  const n = L.on.length, seen = L.on.map((_, f) => f).filter((f) => L.on[f]);
  const kinds = (['fill', 'stroke'] as const).filter((k) => L[k]);
  const raw = { fill: L.fills, stroke: L.strokes };
  const soft = { fill: L.fills, stroke: L.strokes };
  const top = { fill: 1, stroke: 1 };
  for (const k of kinds) {
    soft[k] = perFrame(colourKeys(L, k, fps, { wrap: true, held: false }), n);
    top[k] = Math.max(0.001, ...seen.map((f) => raw[k][f][3]));
  }
  const share = (of: typeof raw, f: number) => Math.max(...kinds.map((k) => of[k][f][3] / top[k]));
  const states: { v: number[]; paint: Paint }[] = [], at: number[] = [];
  let full = false;
  for (let f = 0; f < n; f++) {
    if (!L.on[f]) { at.push(at[f - 1] ?? -1); continue; }
    const s = share(raw, f);
    if (s < 0.004 && f && at[f - 1] >= 0) { at.push(at[f - 1]); continue; }
    const v = kinds.flatMap((k) => [...raw[k][f].slice(0, 3), s ? (raw[k][f][3] / top[k] / s) * 255 : 255]);
    let i = states.findIndex((x) => x.v.every((y, j) => Math.abs(y - v[j]) < 6));
    if (i < 0 && states.length >= most) {
      full = true;
      const far = states.map((x) => x.v.reduce((m, y, j) => m + Math.abs(y - v[j]), 0));
      i = far.indexOf(Math.min(...far));
    }
    if (i < 0) {
      const of = (k: 'fill' | 'stroke'): Rgba | null => (L[k] ? [raw[k][f][0], raw[k][f][1], raw[k][f][2], s ? raw[k][f][3] / s : top[k]] : null);
      i = states.push({ v, paint: { fill: of('fill'), stroke: of('stroke') } }) - 1;
    }
    at.push(i);
  }
  if (full && most > 2 && kinds.length > 1) return null;
  const show = states.map(() => Array<number>(n).fill(0)), ramp = Math.max(1, Math.round(0.26 * fps));
  let from = at[0], since = -ramp;
  for (let f = 0; f < n; f++) {
    if (f && at[f] !== at[f - 1]) { from = at[f - 1]; since = L.on[f] && L.on[f - 1] ? f : -ramp; }
    if (!L.on[f]) continue;
    const s = share(soft, f), t = Math.min(1, (f - since) / ramp), now = at[f];
    // the drawing beneath stays solid while the one above it fades, so nothing shows through
    if (t < 1 && from >= 0 && from !== now) {
      show[Math.min(from, now)][f] = s;
      show[Math.max(from, now)][f] = s * (now > from ? t : 1 - t);
    } else show[now][f] = s;
  }
  return states.map((x, i) => ({ paint: x.paint, show: show[i] })).filter((x) => x.show.some((v) => v > 0.004));
}

/* ------------------------------------------------------------------ writing */

const dOf = (subs: Sub[], curved: boolean) =>
  subs.map((s) => {
    const p = (a: P, b: P = [0, 0]) => `${r2(a[0] + b[0])} ${r2(a[1] + b[1])}`;
    // points that only wait on the one before them are left out
    const v = curved ? s.v : s.v.filter((q, j) => !j || q[0] !== s.v[j - 1][0] || q[1] !== s.v[j - 1][1]);
    if (!curved) return `M${(v.length > 1 ? v : [v[0], v[0]]).map((q) => p(q)).join('L')}${s.closed ? 'Z' : ''}`;
    const n = v.length;
    let d = `M${p(v[0])}`;
    for (let j = 0; j < (s.closed ? n : n - 1); j++) {
      const k = (j + 1) % n;
      d += `C${p(v[j], s.o[j])} ${p(v[k], s.i[k])} ${p(v[k])}`;
    }
    return d + (s.closed ? 'Z' : '');
  }).join('');

const paintAttrs = (p: Paint, L: Layer) => {
  const one = (kind: 'fill' | 'stroke', c: Rgba) => ` ${kind}="${hex(c)}"${c[3] < 0.995 ? ` ${kind}-opacity="${r2(c[3])}"` : ''}`;
  return (
    (p.fill ? one('fill', p.fill) : ' fill="none"') +
    (p.stroke
      ? `${one('stroke', p.stroke)} stroke-width="${r2(L.width / 0.9)}" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"${L.dash.length ? ` stroke-dasharray="${L.dash.join(' ')}"` : ''}`
      : '')
  );
};

/** Whether one part of a filled shape sits inside another (a hole): those must stay one path. */
const nested = (g: Sub[]) => {
  const b = g.map((s) => boxOf([s], true));
  return b.some((p, i) => b.some((q, j) => i !== j && p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h));
};

/** One shape's motion as data, for tools that take keyframes rather than CSS (the Figma plugin).
 *  Times in seconds. `moves`: [t, x, y, rotate°, skewX°, scale x, scale y] about the shape's centre,
 *  as in the CSS; `fades`: [t, opacity]. */
export type ShapeMotion = { moves?: number[][]; fades?: number[][] };

/** The drawing and its motion, ready to sit inside an <svg>. `uid` keeps its names apart from other files'.
 *  With `motion`, the motion is collected there by shape id instead of being written as CSS. */
export function editableFilm(film: Film, uid: string, motion?: Map<string, ShapeMotion>): string {
  const n = film.frames, css: string[] = [], rules = new Map<string, string>();
  const masks = (s: string) => s.replace(/hl-fd/g, `${uid}-fd`);
  const pct = (t: number) => `${r3((t / n) * 100)}%`;
  /** Equal motion is written once and shared. */
  const rule = (body: string) => {
    let k = rules.get(body);
    if (!k) {
      rules.set(body, (k = `${uid}-m${rules.size + 1}`));
      css.push(`@keyframes ${k}{${body}}.${k}{transform-box:fill-box;transform-origin:center;animation:${k} ${r2(n / film.fps)}s linear infinite}`);
    }
    return k;
  };
  let body = '';
  const count = { face: 0, line: 0 };

  const draw = (L: Layer, tints: Tint[]) => {
    const whole = posesOf(L.geo, L.on, L.curved, L.stroke);
    let parts: { geo: Sub[][]; poses: Pose[] }[] = [{ geo: L.geo, poses: whole }];
    const many = L.geo[0].length;
    if (whole.length > 1 && many > 1 && (!L.fill || !L.geo.some((g, f) => L.on[f] && g !== L.geo[f - 1] && nested(g)))) {
      const split = L.geo[0].map((_, i) => {
        const same = new Map<Sub, Sub[]>();
        const geo = L.geo.map((g) => same.get(g[i]) ?? (same.set(g[i], [g[i]]), same.get(g[i])!));
        return { geo, poses: posesOf(geo, L.on, L.curved, L.stroke) };
      });
      if (split.reduce((s, p) => s + p.poses.length, 0) < whole.length * 2 + many) parts = split;
    }
    const mask = L.mask ? ` mask="${masks(L.mask)}"` : '';
    for (const { poses } of parts) {
      const name = `${uid}-${L.fill ? 'face' : 'line'}-${++count[L.fill ? 'face' : 'line']}`;
      let out = '', made = 0;
      for (const tint of tints) for (const pose of poses) {
        const show = tint.show.map((v, f) => (pose.mats.has(f) ? v : 0));
        if (!show.some((v) => v > 0.004)) continue;
        // one animation per shape, moves and fades together: Figma reads only one
        const keys = new Map<string, string[]>();
        const key = (t: number, text: string) => keys.set(pct(t), [...(keys.get(pct(t)) ?? []), text]);
        const id = `${name}${made ? `-${made + 1}` : ''}`;
        const data: ShapeMotion = {};
        const sec = (t: number) => r4(t / film.fps);
        const path = moves(pose, L.curved, n);
        const still = path.every((k) => k.v.every((v, i) => Math.abs(v - (i > 3 ? 1 : 0)) < (i > 3 ? 0.0005 : 0.02)));
        if (!still) {
          const slide = path.every((k) => Math.abs(k.v[2]) < 0.01 && Math.abs(k.v[3]) < 0.01 && Math.abs(k.v[4] - 1) < 0.0005 && Math.abs(k.v[5] - 1) < 0.0005);
          const text = ([x, y, turn, lean, sx, sy]: Move) =>
            `transform:translate(${r2(x)}px,${r2(y)}px)${slide ? '' : ` rotate(${r2(turn)}deg) skewX(${r2(lean)}deg) scale(${round(sx, 1e4)},${round(sy, 1e4)})`}`;
          if (path[0].t > 0) key(0, text(path[0].v));
          for (const k of path) key(k.t, text(k.v));
          if (path[path.length - 1].t < n) key(n, text(path[path.length - 1].v));
          const all = [...(path[0].t > 0 ? [{ t: 0, v: path[0].v }] : []), ...path, ...(path[path.length - 1].t < n ? [{ t: n, v: path[path.length - 1].v }] : [])];
          data.moves = all.map((k) => [sec(k.t), r2(k.v[0]), r2(k.v[1]), r2(k.v[2]), r2(k.v[3]), round(k.v[4], 1e4), round(k.v[5], 1e4)]);
        }
        if (show.some((v) => Math.abs(v - show[0]) > 0.004)) for (const k of fades(show)) key(k.t, `opacity:${r2(k.v)}`), (data.fades ??= []).push([sec(k.t), r2(k.v)]);
        if (motion && (data.moves || data.fades)) motion.set(id, data);
        const cls = motion ? '' : keys.size ? ' class="' + rule([...keys].sort((a, b) => parseFloat(a[0]) - parseFloat(b[0])).map(([t, v]) => `${t}{${v.join(';')}}`).join('')) + '"' : '';
        out += `<path id="${id}"${cls} d="${dOf(pose.base, L.curved)}"${paintAttrs(tint.paint, L)}${show[0] < 0.995 ? ` opacity="${r2(show[0])}"` : ''}/>`;
        made++;
      }
      body += mask && out ? `<g${mask}>${out}</g>` : out;
    }
  };

  for (const L of film.layers) {
    const tints = tintsOf(L, film.fps, 4);
    if (tints) draw(L, tints);
    else {
      // fill and line change on their own: draw them as two shapes
      for (const only of [{ ...L, stroke: false }, { ...L, fill: false }]) draw(only, tintsOf(only, film.fps, 4)!);
    }
  }
  return `${css.length ? `<style>${css.join('')}</style>` : ''}${film.defs ? `<defs>${masks(film.defs)}</defs>` : ''}${body}`;
}

/** For the Figma plugin: the still drawing (frame 0, no CSS) and each shape's motion by id. */
export function editableParts(film: Film, o: { uid: string; title: string; ground: string | null }) {
  const motion = new Map<string, ShapeMotion>();
  const body = editableFilm(film, o.uid, motion);
  const svg =
    `<svg id="${o.uid}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" fill="none" role="img" aria-label="${o.title}">` +
    `${o.ground ? `<rect id="${o.uid}-background" width="${W}" height="${H}" fill="${o.ground}"/>` : ''}${body}</svg>`;
  return { svg, motion: Object.fromEntries(motion), duration: r4(film.frames / film.fps) };
}

/** The whole file. Its size is the drawing's own, so a design tool brings lines and motion in unscaled. */
export function editableSvg(film: Film, o: { uid: string; title: string; ground: string | null }): string {
  return (
    `<svg id="${o.uid}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" fill="none" role="img" aria-label="${o.title}">` +
    `${o.ground ? `<rect id="${o.uid}-background" width="${W}" height="${H}" fill="${o.ground}"/>` : ''}${editableFilm(film, o.uid)}</svg>`
  );
}

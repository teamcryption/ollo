// Download files for a live (Hairline) illustration, in each way it runs:
//                animated                  interactive / scroll
//   SVG          one SVG that loops        one SVG with its own engine inside: it answers the pointer, or the scroll
//   PNG          one animated PNG (APNG)   zip: a page that answers, and the pictures it uses
//   Lottie       one Lottie JSON           zip: a page that answers, and the Lottie JSON
// A PNG or a Lottie JSON has no way to hear a pointer or a scroll by itself, hence the page.
import { loadHairline } from './data';
import { hairlineFigures, liveVars, type Kernel, type LiveLook, type LiveMode } from './hairline';
import { THEME_BG, THEME_INK } from './illustration';
import {
  H, W, colourKeys, motionOf, recordLap, recordPoses, shownKeys,
  type Film, type Key, type Layer, type Poses, type Rgba, type Sub,
} from './live-record';

export type LiveFormat = 'svg' | 'png' | 'lottie';
/** `ground` is the card behind the drawing: a hex colour, or null for none. */
export type LiveJob = LiveLook & { name: string; title: string; mode: LiveMode; ground: string | null };
export type LiveFile = { filename: string; data: string | Blob; type: string };

const FPS = 30;
const PNG_SCALE = 2; // 800 × 640
const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;
const r4 = (n: number) => Math.round(n * 10000) / 10000;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const hex = (c: Rgba) => '#' + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const safe = (name: string) => name.replace(/[^a-z0-9-]/gi, '-');

export async function liveFile(job: LiveJob, format: LiveFormat): Promise<LiveFile> {
  const { name, mode } = job;
  if (format === 'svg') {
    const svg = mode === 'animated' ? animatedSvg(await recordLap(name, job, FPS), job) : await liveSvg(job);
    return { filename: `${name}-${mode}.svg`, data: svg, type: 'image/svg+xml' };
  }
  if (mode === 'animated') {
    if (format === 'lottie') return { filename: `${name}-animated.json`, data: JSON.stringify(filmLottie(await recordLap(name, job, FPS), job)), type: 'application/json' };
    return { filename: `${name}-animated.png`, data: await apng(await recordLap(name, job, 20), job), type: 'image/png' };
  }
  const files = format === 'lottie' ? await lottiePage(job) : await pngPage(job);
  return { filename: `${name}-${mode}-${format}.zip`, data: await zip(files), type: 'application/zip' };
}

/** The text the Copy button gives: the SVG for the mode, or the looping Lottie JSON. */
export async function liveText(job: LiveJob, format: 'svg' | 'lottie'): Promise<string> {
  const f = await liveFile(format === 'svg' ? job : { ...job, mode: 'animated' }, format);
  return f.data as string;
}

/** The rest pose as a PNG (what a clipboard can hold). */
export async function restPng(job: LiveJob): Promise<Blob> {
  const { film } = await recordPoses(job.name, job, 0, 0, 0);
  const c = board();
  paint(c.getContext('2d')!, film, 0, job.ground);
  return pngOf(c);
}

/* ------------------------------------------------------------------ SVG */

/** A line redrawn in most frames is written to a tenth of a unit, so its file stays small. */
const busyLine = (keys: Key<Sub[]>[]) => keys.length > 90;

const dOf = (subs: Sub[], curved: boolean, r = r2) =>
  subs.map((s) => {
    const p = (a: number[], b: number[] = [0, 0]) => `${r(a[0] + b[0])} ${r(a[1] + b[1])}`;
    if (!curved) return `M${s.v.map((v) => p(v)).join(' ')}${s.closed ? 'Z' : ''}`;
    const n = s.v.length, segs: string[] = [];
    for (let j = 0; j < (s.closed ? n : n - 1); j++) {
      const k = (j + 1) % n;
      segs.push(`${p(s.v[j], s.o[j])} ${p(s.v[k], s.i[k])} ${p(s.v[k])}`);
    }
    return `M${p(s.v[0])}${segs.length ? `C${segs.join(' ')}` : ''}${s.closed ? 'Z' : ''}`;
  }).join('');

/** <animate> values and times from keys; a cut is two values at one time. */
function smil<T>(keys: Key<T>[], frames: number, text: (v: T) => string) {
  // mostly jumps, frame after frame: say each value once and step through them
  if (keys.filter((k) => k.cut).length > keys.length / 2 && keys.every((k, i) => !i || k.cut || k.f - keys[i - 1].f <= 2)) {
    const list = keys.filter((k) => k.f < frames);
    return `calcMode="discrete" values="${list.map((k) => text(k.v)).join(';')}" keyTimes="${list.map((k) => r4(k.f / frames)).join(';')}"`;
  }
  const vals: string[] = [], times: number[] = [];
  keys.forEach((k, i) => {
    if (k.cut && i) { vals.push(text(keys[i - 1].v)); times.push(k.f / frames); }
    vals.push(text(k.v));
    times.push(k.f / frames);
  });
  if (times[times.length - 1] < 1) { vals.push(vals[vals.length - 1]); times.push(1); }
  return `values="${vals.join(';')}" keyTimes="${times.map(r4).join(';')}"`;
}

const strokeAttrs = (L: Layer) =>
  ` stroke-width="${r2(L.width / 0.9)}" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"${L.dash.length ? ` stroke-dasharray="${L.dash.join(' ')}"` : ''}`;
const colourAttr = (kind: 'fill' | 'stroke', c: Rgba) => ` ${kind}="${hex(c)}"${c[3] < 0.999 ? ` ${kind}-opacity="${r2(c[3])}"` : ''}`;

/** Self-contained loop: every moving line carries its own keyframes (SMIL), so it also plays as an <img>. */
function filmSvg(film: Film, uid: string, moving: boolean) {
  const n = film.frames, dur = `dur="${r2(n / film.fps)}s" repeatCount="indefinite"`;
  const masks = (s: string) => s.replace(/hl-fd/g, `${uid}-fd`);
  let out = film.defs ? `<defs>${masks(film.defs)}</defs>` : '';
  for (const L of film.layers) {
    if (!moving && !L.on[0]) continue;
    const m = moving ? motionOf(L, { wrap: true, held: false }) : { kind: 'still' as const, geo: L.geo[0] };
    const inner: string[] = [];
    let d = '';
    if (m.kind === 'morph') {
      const r = busyLine(m.keys) ? r1 : r2;
      d = dOf(m.keys[0].v, L.curved, r);
      inner.push(`<animate attributeName="d" ${smil(m.keys, n, (g) => dOf(g, L.curved, r))} ${dur}/>`);
    } else {
      d = dOf(m.geo, L.curved);
      if (m.kind === 'slide') inner.push(`<animateTransform attributeName="transform" type="translate" ${smil(m.keys, n, (v) => `${r2(v[0])} ${r2(v[1])}`)} ${dur}/>`);
    }
    if (moving) {
      for (const kind of ['fill', 'stroke'] as const) {
        if (!L[kind]) continue;
        const keys = colourKeys(L, kind, film.fps, { wrap: true, held: false });
        if (keys.length < 2) continue;
        inner.push(`<animate attributeName="${kind}" ${smil(keys, n, hex)} ${dur}/>`);
        if (keys.some((k) => k.v[3] < 0.999)) inner.push(`<animate attributeName="${kind}-opacity" ${smil(keys, n, (v) => String(r2(v[3])))} ${dur}/>`);
      }
      const on = shownKeys(L);
      if (on.length > 1) {
        inner.push(`<animate attributeName="display" calcMode="discrete" values="${on.map((k) => (k[1] ? 'inline' : 'none')).join(';')}" keyTimes="${on.map((k) => r4(k[0] / n)).join(';')}" ${dur}/>`);
      }
    }
    const start = m.kind === 'slide' && (m.keys[0].v[0] || m.keys[0].v[1]) ? ` transform="translate(${r2(m.keys[0].v[0])} ${r2(m.keys[0].v[1])})"` : '';
    const attrs =
      `d="${d}"${start}${L.fill ? colourAttr('fill', L.fills[0]) : ' fill="none"'}${L.stroke ? colourAttr('stroke', L.strokes[0]) + strokeAttrs(L) : ''}` +
      `${L.mask ? ` mask="${masks(L.mask)}"` : ''}${L.on[0] ? '' : ' display="none"'}`;
    out += inner.length ? `<path ${attrs}>${inner.join('')}</path>` : `<path ${attrs}/>`;
  }
  return out;
}

const openSvg = (job: LiveJob, extra = '') =>
  `<svg id="${safe(job.name)}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="800" height="640" role="img" aria-label="${esc(job.title)}"${extra}>`;
const card = (ground: string | null) => (ground ? `<rect width="${W}" height="${H}" fill="${ground}"/>` : '');

function animatedSvg(film: Film, job: LiveJob) {
  return `${openSvg(job)}${card(job.ground)}${filmSvg(film, safe(job.name), true)}</svg>`;
}

/**
 * The SVG that answers: the engine and this one figure run inside it. Where scripts cannot run (an
 * <img>, a design tool) it stays the rest pose. Interactive follows the pointer. Scroll walks the tour
 * by the page's scroll when it sits in a page, and by its own wheel, drag or arrow keys when it is
 * opened by itself; the pointer works there too.
 */
async function liveSvg(job: LiveJob) {
  const [data, { film }] = await Promise.all([loadHairline(), recordPoses(job.name, job, 0, 0, 0)]);
  await hairlineFigures();
  const uid = safe(job.name), HL = (window as unknown as { HL: Kernel }).HL;
  // the engine's stylesheet, aimed at this file's own drawing group
  const css = HL.css(false)
    .replace(/:where\(\[data-hairline\]>svg\)/g, `:where(#${uid} .live)`)
    .split('}').filter((r) => r.includes(`#${uid} .live`) && !r.includes('position:absolute')).map((r) => `${r}}`).join('');
  const vars = Object.entries(liveVars(job)).map(([k, v]) => `${k.replace('--hairline', '--hl')}:${v}`).join(';');
  const code = data.kernel.replace(/^\s*(\/\*[\s\S]*?\*\/\s*)+/, '');
  const js = `(function(){
var doc=document,root=doc.currentScript?doc.currentScript.ownerSVGElement:doc.getElementById(${JSON.stringify(uid)});
var live=root.querySelector('.live'),stage=root.querySelector('.stage'),rest=root.querySelector('.rest');
var IntersectionObserver=function(cb){this.observe=function(t){cb([{target:t,isIntersecting:true}])};this.unobserve=this.disconnect=function(){}};
${code}
var fig;function hairline(f){fig=f}
(function(){${data.figures[job.name].code}
})();
rest.remove();
fig.mount({stage:stage,svg:live,read:{textContent:''}},fig.range[1]);
${job.mode === 'scroll' ? SCROLL_JS : ''}})();`;
  return (
    `${openSvg(job, ` style="${vars};--hl-sw:1;touch-action:${job.mode === 'scroll' ? 'none' : 'pan-y'};user-select:none;-webkit-user-select:none"`)}` +
    `<style>${esc(css).replace(/&gt;/g, '>')}</style>${card(job.ground)}<g class="rest">${filmSvg(film, uid, false)}</g><g class="live"></g>` +
    `<rect class="stage" width="${W}" height="${H}" fill="transparent"/>` +
    `<script><![CDATA[${js.replace(/\]\]>/g, ']] >')}]]></script></svg>`
  );
}

// Walks the tour from 0 to 1. `t` outside that is rest.
const SCROLL_JS = `
var S=(fig.tour||HL.LAP).filter(Boolean),inside=false,alone=doc.documentElement===root,t=-1,goal=-1,raf=0;
function send(type,x,y){var r=stage.getBoundingClientRect();stage.dispatchEvent(new PointerEvent(type,{pointerType:'mouse',pointerId:1,clientX:r.left+x/400*r.width,clientY:r.top+y/320*r.height}))}
function go(t){if(t<0||t>1){if(inside){inside=false;send('pointerleave',0,0)}return}inside=true;
var k=Math.min(S.length-1.0001,t*(S.length-1)),i=Math.max(0,Math.floor(k)),f=k-i,a=S[i],b=S[i+1]||a;send('pointermove',a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f)}
var win=window,box=root;
if(alone){try{if(win.frameElement){box=win.frameElement;win=win.parent;alone=false}}catch(e){}}
if(alone){
var ease=function(){t+=(goal-t)*.18;if(Math.abs(goal-t)<.002)t=goal;go(t);raf=t===goal?0:requestAnimationFrame(ease)};
var by=function(d){if(goal<0){if(d<=0)return;t=goal=0}goal=goal+d;if(goal<0)goal=t=-1;if(goal>1)goal=1;if(goal<0)go(-1);else if(!raf)raf=requestAnimationFrame(ease)};
addEventListener('wheel',function(e){e.preventDefault();by((e.deltaMode?e.deltaY*30:e.deltaY)/1400)},{passive:false});
addEventListener('keydown',function(e){if(e.key==='ArrowDown'||e.key==='PageDown'||e.key===' ')by(.08);if(e.key==='ArrowUp'||e.key==='PageUp')by(-.08)});
var y0=null;addEventListener('touchstart',function(e){y0=e.touches[0].clientY},{passive:true});
addEventListener('touchmove',function(e){var y=e.touches[0].clientY;by((y0-y)/500);y0=y},{passive:true});
}else{
root.style.touchAction='pan-y';
var drive=function(){raf=0;var r=box.getBoundingClientRect();go(((win.innerHeight-r.top)/(win.innerHeight+r.height)-.15)/.7)};
var on=function(){if(!raf)raf=win.requestAnimationFrame(drive)};
win.addEventListener('scroll',on,{passive:true,capture:true});win.addEventListener('resize',on);on()}
`;

/* ------------------------------------------------------------------ Lottie */

const st = (k: unknown) => ({ a: 0, k });
const rgb1 = (c: Rgba) => [r4(c[0] / 255), r4(c[1] / 255), r4(c[2] / 255), 1];
const NUMS = { o: { x: 0, y: 0 }, i: { x: 1, y: 1 } };
const VECS = { o: { x: [0], y: [0] }, i: { x: [1], y: [1] } };

function lottieKeys<T>(keys: Key<T>[], map: (v: T) => unknown, ease: object) {
  if (keys.length < 2) return st(map(keys[0].v));
  return {
    a: 1,
    k: keys.map((k, i) => {
      const next = keys[i + 1], s = map(k.v);
      return { t: k.f, s: Array.isArray(s) ? s : [s], ...(next ? (next.cut ? { h: 1 } : ease) : {}) };
    }),
  };
}
const shapeOf = (s: Sub, r = r2) => {
  const z = (p: number[][]) => p.map((v) => [r1(v[0]), r1(v[1])]);
  return { c: s.closed, v: s.v.map((v) => [r(v[0]), r(v[1])]), i: z(s.i), o: z(s.o) };
};

/** Lottie JSON of a film. `held`: every frame is its own pose (the pages step through them). */
function filmLottie(film: Film, job: LiveJob, held = false) {
  const n = film.frames, o = { wrap: !held, held };
  const groups = film.layers.map((L) => {
    const m = motionOf(L, o);
    const geo = m.kind === 'morph' ? m.keys[0].v : m.geo;
    const it: unknown[] = geo.map((_, i) => ({
      ty: 'sh',
      ks: m.kind === 'morph' ? lottieKeys(m.keys, (g) => shapeOf(g[i], busyLine(m.keys) ? r1 : r2), NUMS) : st(shapeOf(geo[i])),
    }));
    // a fading mirror is drawn at a flat third: Lottie has no gradient masks
    const dim = L.mask ? 0.35 : 1;
    if (L.stroke) {
      const keys = colourKeys(L, 'stroke', film.fps, o);
      it.push({
        ty: 'st', c: lottieKeys(keys, rgb1, VECS), o: lottieKeys(keys, (c) => [r2(c[3] * 100 * dim)], VECS), w: st(r2(L.width / 0.9)), lc: 2, lj: 2, ml: 4,
        ...(L.dash.length ? { d: [...L.dash.map((v, i) => ({ n: i % 2 ? 'g' : 'd', v: st(v) })), { n: 'o', v: st(0) }] } : {}),
      });
    }
    if (L.fill) {
      const keys = colourKeys(L, 'fill', film.fps, o);
      it.push({ ty: 'fl', c: lottieKeys(keys, rgb1, VECS), o: lottieKeys(keys, (c) => [r2(c[3] * 100 * dim)], VECS), r: 1 });
    }
    const on = shownKeys(L).map(([f, v]) => ({ f, v: v ? 100 : 0, cut: true }));
    it.push({
      ty: 'tr', a: st([0, 0]), s: st([100, 100]), r: st(0), sk: st(0), sa: st(0),
      p: m.kind === 'slide' ? lottieKeys(m.keys, (v) => [r2(v[0]), r2(v[1])], VECS) : st([0, 0]),
      o: lottieKeys(on, (v) => [v], VECS),
    });
    return { ty: 'gr', it };
  });
  if (job.ground) {
    const c = job.ground, v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    groups.unshift({
      ty: 'gr',
      it: [
        { ty: 'rc', p: st([W / 2, H / 2]), s: st([W, H]), r: st(0) },
        { ty: 'fl', c: st(rgb1([v[0], v[1], v[2], 1])), o: st(100), r: 1 },
        { ty: 'tr', a: st([0, 0]), p: st([0, 0]), s: st([100, 100]), r: st(0), o: st(100), sk: st(0), sa: st(0) },
      ],
    });
  }
  return {
    v: '5.7.4', fr: film.fps, ip: 0, op: n, w: W, h: H, nm: job.title, ddd: 0, assets: [],
    layers: [{
      ddd: 0, ind: 1, ty: 4, nm: job.name, sr: 1, ao: 0, ip: 0, op: n + (held ? 1 : 0), st: 0, bm: 0,
      ks: { o: st(100), r: st(0), p: st([0, 0, 0]), a: st([0, 0, 0]), s: st([100, 100, 100]) },
      shapes: groups.reverse(), // Lottie draws the first shape on top
    }],
    meta: { g: 'ollo library' },
  };
}

/* ------------------------------------------------------------------ canvas */

function board() {
  const c = document.createElement('canvas');
  c.width = W * PNG_SCALE;
  c.height = H * PNG_SCALE;
  return c;
}
const css = (c: Rgba, dim: number) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${c[3] * dim})`;
const paths = new WeakMap<Sub[], Path2D>();

function paint(ctx: CanvasRenderingContext2D, film: Film, f: number, ground: string | null, colours?: { fill: Rgba[]; stroke: Rgba[] }[]) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  if (ground) {
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  }
  ctx.setTransform(PNG_SCALE, 0, 0, PNG_SCALE, 0, 0);
  ctx.lineJoin = ctx.lineCap = 'round';
  film.layers.forEach((L, i) => {
    if (!L.on[f]) return;
    const g = L.geo[f], dim = L.mask ? 0.35 : 1;
    let p = paths.get(g);
    if (!p) paths.set(g, (p = new Path2D(dOf(g, L.curved))));
    if (L.fill) {
      ctx.fillStyle = css(colours?.[i].fill[f] ?? L.fills[f], dim);
      ctx.fill(p);
    }
    if (L.stroke) {
      ctx.strokeStyle = css(colours?.[i].stroke[f] ?? L.strokes[f], dim);
      ctx.lineWidth = L.width;
      ctx.setLineDash(L.dash);
      ctx.stroke(p);
    }
  });
}
const pngOf = (c: HTMLCanvasElement) => new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('png'))), 'image/png'));

/** Keys back to one colour per frame, so the eased colour changes reach the pictures too. */
function perFrame(keys: Key<Rgba>[], n: number): Rgba[] {
  const out: Rgba[] = [];
  let k = 0;
  for (let f = 0; f < n; f++) {
    while (k + 1 < keys.length && keys[k + 1].f <= f) k++;
    const a = keys[k], b = keys[k + 1], t = b && !b.cut ? (f - a.f) / (b.f - a.f) : 0;
    out.push(b ? (a.v.map((v, i) => v + (b.v[i] - v) * t) as Rgba) : a.v);
  }
  return out;
}

/* ------------------------------------------------------------------ animated PNG */

const CRC = /* @__PURE__ */ (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
const crc32 = (...parts: Uint8Array[]) => {
  let c = 0xffffffff;
  for (const b of parts) for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const enc = new TextEncoder();
async function squeeze(data: Uint8Array, kind: 'deflate' | 'deflate-raw') {
  const s = new Blob([data as BlobPart]).stream().pipeThrough(new CompressionStream(kind));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
function chunk(type: string, data: Uint8Array) {
  const out = new Uint8Array(12 + data.length), v = new DataView(out.buffer), t = enc.encode(type);
  v.setUint32(0, data.length);
  out.set(t, 4);
  out.set(data, 8);
  v.setUint32(8 + data.length, crc32(t, data));
  return out;
}

/**
 * Up to 256 exact RGBA colours, the commonest first, skipping ones too close to a colour already in.
 * Line art is a few flat colours and their soft edges, so its flat colours come through unchanged.
 */
function paletteOf(shots: Uint8ClampedArray[]): number[][] {
  const count = new Map<number, number>();
  for (const d of shots) {
    const px = new Uint32Array(d.buffer, d.byteOffset, d.length / 4);
    for (let i = 0, run = 0; i < px.length; i += run) {
      for (run = 1; px[i + run] === px[i]; run++);
      count.set(px[i], (count.get(px[i]) ?? 0) + run);
    }
  }
  const seen = [...count].sort((a, b) => b[1] - a[1]).map(([v]) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, v >>> 24]);
  const out: number[][] = [];
  for (const gap of [900, 150, 30]) {
    for (const c of seen) {
      if (out.length >= 256) return out;
      if (out.every((p) => apart(p, c) > gap)) out.push(c);
    }
  }
  return out;
}
const apart = (a: number[], b: number[]) => {
  const k = Math.min(a[3], b[3]) / 255; // colour counts less the clearer it is
  return ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2) * k * k + 2 * (a[3] - b[3]) ** 2;
};
function indexer(palette: number[][]) {
  const known = new Map<number, number>();
  return (d: Uint8ClampedArray) => {
    const px = new Uint32Array(d.buffer, d.byteOffset, d.length / 4), out = new Uint8Array(px.length);
    let last = px[0] ^ 1, at = 0;
    for (let i = 0; i < px.length; i++) {
      const v = px[i];
      if (v !== last) {
        last = v;
        let k = known.get(v);
        if (k === undefined) {
          const c = [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, v >>> 24];
          let best = Infinity;
          k = 0;
          for (let j = 0; j < palette.length; j++) {
            const e = apart(palette[j], c);
            if (e < best) { best = e; k = j; }
          }
          known.set(v, k);
        }
        at = k;
      }
      out[i] = at;
    }
    return out;
  };
}

/** Animated PNG: 256 colours, only the part that changed in each frame, equal frames merged. */
async function apng(film: Film, job: LiveJob): Promise<Blob> {
  const c = board(), ctx = c.getContext('2d', { willReadFrequently: true })!, w = c.width, h = c.height, n = film.frames;
  const o = { wrap: true, held: false };
  const colours = film.layers.map((L) => ({ fill: perFrame(colourKeys(L, 'fill', film.fps, o), n), stroke: perFrame(colourKeys(L, 'stroke', film.fps, o), n) }));
  const shot = (f: number) => {
    paint(ctx, film, f, job.ground, colours);
    return ctx.getImageData(0, 0, w, h).data;
  };
  // one palette for the whole loop, from frames spread across it
  const palette = paletteOf([...new Set(Array.from({ length: 6 }, (_, i) => Math.floor((i * n) / 6)))].map(shot));
  const index = indexer(palette);
  const plte = new Uint8Array(palette.length * 3), trns = new Uint8Array(palette.length);
  palette.forEach((p, i) => {
    plte.set(p.slice(0, 3), i * 3);
    trns[i] = p[3];
  });

  type Frame = { x: number; y: number; w: number; h: number; data: Uint8Array; hold: number };
  const out: Frame[] = [];
  let prev: Uint8Array | null = null;
  for (let f = 0; f < n; f++) {
    const px = index(shot(f));
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    if (!prev) [x0, y0, x1, y1] = [0, 0, w - 1, h - 1];
    else {
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
        if (px[i] === prev[i]) continue;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
    if (x1 < 0) out[out.length - 1].hold++;
    else {
      const fw = x1 - x0 + 1, fh = y1 - y0 + 1, raw = new Uint8Array((fw + 1) * fh);
      for (let y = 0; y < fh; y++) raw.set(px.subarray((y0 + y) * w + x0, (y0 + y) * w + x0 + fw), y * (fw + 1) + 1);
      out.push({ x: x0, y: y0, w: fw, h: fh, data: await squeeze(raw, 'deflate'), hold: 1 });
    }
    prev = px;
  }

  const u32 = (...v: number[]) => { const d = new DataView(new ArrayBuffer(v.length * 4)); v.forEach((x, i) => d.setUint32(i * 4, x)); return new Uint8Array(d.buffer); };
  const parts: Uint8Array[] = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])];
  parts.push(chunk('IHDR', new Uint8Array([...u32(w, h), 8, 3, 0, 0, 0])), chunk('acTL', u32(out.length, 0)), chunk('PLTE', plte));
  if (!job.ground) parts.push(chunk('tRNS', trns));
  let seq = 0;
  out.forEach((f, i) => {
    const ctl = new DataView(new ArrayBuffer(26));
    [seq++, f.w, f.h, f.x, f.y].forEach((v, k) => ctl.setUint32(k * 4, v));
    ctl.setUint16(20, f.hold);
    ctl.setUint16(22, film.fps);
    parts.push(chunk('fcTL', new Uint8Array(ctl.buffer)));
    if (!i) parts.push(chunk('IDAT', f.data));
    else {
      const d = new Uint8Array(4 + f.data.length);
      new DataView(d.buffer).setUint32(0, seq++);
      d.set(f.data, 4);
      parts.push(chunk('fdAT', d));
    }
  });
  parts.push(chunk('IEND', new Uint8Array()));
  return new Blob(parts as BlobPart[], { type: 'image/png' });
}

/* ------------------------------------------------------------------ pages that answer (zip) */

type Entry = [string, string | Uint8Array];
const COLS = 12, ROWS = 9, WALK = 60;
const posesFor = (job: LiveJob): Promise<Poses> => (job.mode === 'scroll' ? recordPoses(job.name, job, 10, 8, WALK) : recordPoses(job.name, job, COLS, ROWS, 0));

/**
 * The page: `show(i)` puts pose i up. Interactive eases from the pointer's last place to its new one
 * across the pose grid; Scroll walks the tour poses by how far the page has scrolled, and the pointer
 * still works over the drawing.
 */
function page(job: LiveJob, p: Poses, body: string, setup: string, note: string) {
  const bg = job.ground ?? THEME_BG[job.theme], ink = THEME_INK[job.theme], scroll = job.mode === 'scroll';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(job.title)}</title>
<!-- ${note} -->
<style>
body{margin:0;background:${bg};color:${ink};font:14px/20px system-ui,sans-serif}
.wrap{min-height:100vh;display:grid;place-items:center}
#stage{width:min(800px,92vw);aspect-ratio:5/4;touch-action:pan-y}
#stage>*{display:block;width:100%;height:100%}
${scroll ? '.pad{height:80vh;display:grid;place-items:center;opacity:.6}\n' : ''}</style>
</head>
<body>
${scroll ? '<div class="pad">Scroll down</div>\n' : ''}<div class="wrap"><div id="stage" role="img" aria-label="${esc(job.title)}">${body}</div></div>
${scroll ? '<div class="pad"></div>\n' : ''}${setup}
<script>
(function () {
  var COLS = ${p.cols}, ROWS = ${p.rows}, WALK = ${p.walk};
  var stage = document.getElementById('stage'), cur = null, goal = null, raf = 0, walking = -1, want = -1;
  // pose 0 is rest, then COLS x ROWS poses by pointer place, then WALK poses along the tour
  function cell(p) {
    var c = Math.min(COLS - 1, Math.max(0, Math.floor(p[0] * COLS))), r = Math.min(ROWS - 1, Math.max(0, Math.floor(p[1] * ROWS)));
    return 1 + r * COLS + c;
  }
  function tick() {
    raf = 0;
    if (goal) {
      if (!cur) cur = goal.slice();
      cur[0] += (goal[0] - cur[0]) * 0.22; cur[1] += (goal[1] - cur[1]) * 0.22;
      show(cell(cur));
      if (Math.abs(goal[0] - cur[0]) + Math.abs(goal[1] - cur[1]) > 0.004) wake();
      return;
    }
    cur = null;
    if (want < 0) { walking = -1; show(0); return; }
    walking = walking < 0 ? want : walking + (want - walking) * 0.25;
    if (Math.abs(want - walking) < 0.004) walking = want; else wake();
    show(1 + COLS * ROWS + Math.round(walking * (WALK - 1)));
  }
  function wake() { if (!raf) raf = requestAnimationFrame(tick); }
  function at(e) { var r = stage.getBoundingClientRect(); goal = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; wake(); }
  stage.addEventListener('pointermove', at);
  stage.addEventListener('pointerdown', at);
  stage.addEventListener('pointerleave', function () { goal = null; wake(); });
${scroll ? `  function scrolled() {
    var r = stage.getBoundingClientRect(), t = ((innerHeight - r.top) / (innerHeight + r.height) - 0.15) / 0.7;
    goal = null; want = t < 0 || t > 1 ? -1 : t; wake();
  }
  addEventListener('scroll', scrolled, { passive: true }); addEventListener('resize', scrolled); scrolled();
` : ''}})();
</script>
</body>
</html>
`;
}

async function lottiePage(job: LiveJob): Promise<Entry[]> {
  const { LOTTIE_PLAYER } = await import('./lottie-player');
  const poses = await posesFor(job), lap = await recordLap(job.name, job, FPS);
  const json = JSON.stringify(filmLottie(poses.film, job, true)).replace(/</g, '\\u003c');
  const setup = `<script>/* lottie-web 5.12.2 (MIT, (c) 2015 Bodymovin) */\n${LOTTIE_PLAYER}</script>
<script type="application/json" id="data">${json}</script>
<script>
var anim = lottie.loadAnimation({ container: document.getElementById('stage'), renderer: 'svg', loop: false, autoplay: false, animationData: JSON.parse(document.getElementById('data').textContent) });
function show(i) { anim.goToAndStop(i, true); }
</script>`;
  return [
    ['index.html', page(job, poses, '', setup, `Open this page: the Lottie answers the ${job.mode === 'scroll' ? 'scroll and the pointer' : 'pointer'}. ${job.name}.json is the same drawing as a plain loop, for any Lottie player.`)],
    [`${job.name}.json`, JSON.stringify(filmLottie(lap, job))],
  ];
}

async function pngPage(job: LiveJob): Promise<Entry[]> {
  const poses = await posesFor(job), c = board(), ctx = c.getContext('2d')!, files: Entry[] = [];
  // equal poses share one picture
  const seen = new Map<string, number>(), index: number[] = [];
  for (let f = 0; f < poses.film.frames; f++) {
    paint(ctx, poses.film, f, job.ground);
    const data = new Uint8Array(await (await pngOf(c)).arrayBuffer()), key = `${data.length}:${crc32(data)}`;
    let k = seen.get(key);
    if (k === undefined) {
      seen.set(key, (k = seen.size));
      files.push([`frames/${String(k).padStart(3, '0')}.png`, data]);
    }
    index.push(k);
  }
  const setup = `<script>
var FRAMES = ${JSON.stringify(index)}, pictures = [], view = document.getElementById('view').getContext('2d'), up = -1;
for (var k = 0; k < ${seen.size}; k++) { pictures[k] = new Image(); pictures[k].src = 'frames/' + ('00' + k).slice(-3) + '.png'; }
function show(i) {
  var k = FRAMES[i], im = pictures[k];
  up = k;
  function draw() { if (up !== k) return; view.clearRect(0, 0, ${c.width}, ${c.height}); view.drawImage(im, 0, 0); }
  if (im.complete) draw(); else im.onload = draw;
}
show(0);
</script>`;
  return [
    ['index.html', page(job, poses, `<canvas id="view" width="${c.width}" height="${c.height}"></canvas>`, setup, `Unzip, then open this page: the pictures answer the ${job.mode === 'scroll' ? 'scroll and the pointer' : 'pointer'}. Keep the frames folder next to it.`)],
    ...files,
  ];
}

async function zip(entries: Entry[]): Promise<Blob> {
  const parts: Uint8Array[] = [], central: Uint8Array[] = [];
  let at = 0;
  for (const [name, body] of entries) {
    const raw = typeof body === 'string' ? enc.encode(body) : body, fn = enc.encode(name), sum = crc32(raw);
    const store = name.endsWith('.png'), data = store ? raw : await squeeze(raw, 'deflate-raw');
    const head = (size: number, sig: number, from: number) => {
      const d = new DataView(new ArrayBuffer(size));
      d.setUint32(0, sig, true);
      const s = (o: number, v: number) => d.setUint16(from + o, v, true), l = (o: number, v: number) => d.setUint32(from + o, v, true);
      s(0, 20); s(4, store ? 0 : 8); s(8, 0x21); l(10, sum); l(14, data.length); l(18, raw.length); s(22, fn.length);
      return d;
    };
    const local = head(30, 0x04034b50, 4), c = head(46, 0x02014b50, 6);
    c.setUint16(4, 20, true);
    c.setUint32(42, at, true);
    parts.push(new Uint8Array(local.buffer), fn, data);
    central.push(new Uint8Array(c.buffer), fn);
    at += 30 + fn.length + data.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, entries.length, true);
  end.setUint16(10, entries.length, true);
  end.setUint32(12, central.reduce((s, p) => s + p.length, 0), true);
  end.setUint32(16, at, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)] as BlobPart[], { type: 'application/zip' });
}

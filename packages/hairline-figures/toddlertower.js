/**
 * Toddler tower: a learning tower, four tall posts with a guard rail round
 * the back and sides, low stretchers, a front step on its own short legs and
 * an adjustable standing platform inside. The pointer is how high the child
 * should stand: the platform rises toward it on a spring. At rest the
 * platform sits at mid height, bright. The slider is how quickly it follows.
 *
 * The pattern: one continuous value (terrain's spring) read from the
 * pointer's screen height, which never moves with the drawing.
 */
const { Cam, clamp, fillet, fit, hull, open, poly, proj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const W = 40, D = 44, TOP = 96, LO = 26, HI = 62, REST = 44;
const T = [0.612, 0.612, 0.5], X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
const add = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** A rounded slab: centre c, axes ax, half sizes hs; silhouette plus a crease on the face toward us. */
function slab(P, c, ax, hs, r = 1.6) {
  const pts = [];
  for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) pts.push(P(...add(add(add(c, ax[0], i * hs[0]), ax[1], j * hs[1]), ax[2], k * hs[2])));
  const h = hull(pts);
  let f = 0, s = 1, best = -2;
  for (let a = 0; a < 3; a++) for (const sg of [-1, 1]) { const d = sg * dot(ax[a], T); if (d > best) { best = d; f = a; s = sg; } }
  const [p, q] = [0, 1, 2].filter((a) => a !== f), b = Math.min(1.2, 0.4 * Math.min(hs[p], hs[q]));
  const fc = add(c, ax[f], s * hs[f]);
  const cyc = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => add(add(fc, ax[p], i * (hs[p] - b)), ax[q], j * (hs[q] - b)));
  let n = 0; cyc.forEach((w, i) => { if (dot(w, T) > dot(cyc[n], T)) n = i; });
  return { sil: poly(fillet(h, h.map(() => r))), crease: open([cyc[(n + 3) % 4], cyc[n], cyc[(n + 1) % 4]].map((w) => P(...w))) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[0, 0, 0], [W, 0, 0], [0, D + 12, 0], [W, D + 12, 0], [0, 0, TOP], [W, 0, TOP], [0, D, TOP]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, z0, x1, y1, z1, r) => slab(P, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [X, Y, Z], [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], r);
  const part = (b) => { const s = solid(g); put(s, b); return s; };

  // far to near: back-left post, back rail, left side, back-right post, front-left post
  part(box(0, 0, 0, 3, 3, TOP));
  part(box(3, 0.4, TOP - 7, W - 3, 2.6, TOP - 2));
  part(box(3, 0.4, 8, W - 3, 2.6, 11));
  part(box(0.4, 3, TOP - 7, 2.6, D - 3, TOP - 2));
  part(box(0.4, 3, 8, 2.6, D - 3, 11));
  part(box(W - 3, 0, 0, W, 3, TOP));
  part(box(0, D - 3, 0, 3, D, TOP));
  const plat = solid(g);
  part(box(W - 2.6, 3, TOP - 7, W - 0.4, D - 3, TOP - 2));
  part(box(W - 2.6, 3, 8, W - 0.4, D - 3, 11));
  part(box(3, D + 8, 0, 6, D + 11, 20));
  part(box(3, D - 2, 20, W - 3, D + 12, 23));
  part(box(W - 6, D + 8, 0, W - 3, D + 11, 20));
  part(box(W - 3, D - 3, 0, W, D, TOP));
  plat.sil.classList.add("hi");

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  const draw = () => {
    if (Math.abs(sp.x - drawn) < 0.01) return;
    drawn = sp.x;
    put(plat, box(3.2, 3.2, sp.x - 3, W - 3.2, D - 3.2, sp.x, 1.8));
  };
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const yTop = P(W / 2, D / 2, HI)[1], yLo = P(W / 2, D / 2, LO)[1];
  const xs = [P(0, D + 12, 0)[0], P(W, 0, 0)[0]];
  function aim(p) {
    const over = p && p[0] > xs[0] - 30 && p[0] < xs[1] + 30 && p[1] > P(0, 0, TOP)[1] - 30 && p[1] < P(W, D + 12, 0)[1] + 20;
    sp.t = over ? LO + (HI - LO) * clamp((yLo - p[1]) / (yLo - yTop), 0, 1) : REST;
    read.textContent = over ? Math.round(sp.t) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "toddlertower",
  means: "A toddler learning tower: the standing platform rises toward the pointer, and the read-out gives its height.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[210, 134], [210, 205], [210, 100], null],
  mount,
});

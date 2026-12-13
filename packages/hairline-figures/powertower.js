/**
 * Power tower: a home fitness tower, two tall uprights on splayed floor
 * rails, a wide pull-up bar on top, padded forearm rests with grips at the
 * front, a back pad, and a knee-raise lever under the back pad with a roller
 * pad at its end. The pointer is how high the knees come up: the lever swings
 * forward and up toward it on a spring. At rest it hangs a little forward,
 * the roller bright. The slider is how quickly it follows.
 *
 * The pattern: one continuous value (terrain's spring) read from the pointer
 * on a fixed plane through the lever's pivot.
 */
const { Cam, clamp, fillet, fit, hull, open, poly, proj, rad, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const W = 40, TOP = 150, PZ = 74, ARM = 30, MAX = 90, REST = 22;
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
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[-2, -24, 0], [W + 2, -24, 0], [-2, 46, 0], [W + 2, 46, 0], [-14, 5, TOP], [W + 14, 5, TOP], [20, 6 + ARM + 4, PZ]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, z0, x1, y1, z1, r) => slab(P, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [X, Y, Z], [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], r);
  const part = (b) => { const s = solid(g); put(s, b); return s; };
  const rest = (x) => { part(box(x - 1.5, 26, 104, x + 1.5, 29, 112, 1.2)); part(box(x - 4, 3, 112, x + 4, 30, 117, 2.2)); };

  // far to near: floor rails, the far upright and its rest, the back pad, the lever, the near upright
  part(box(1, -24, 0, W - 1, -20, 3, 1.4));
  part(box(-2, -24, 0, 2, 46, 3, 1.4));
  part(box(W - 2, -24, 0, W + 2, 46, 3, 1.4));
  part(box(-2, -2, 3, 2, 2, TOP, 1.4));
  rest(0);
  part(box(6, 2.5, PZ + 4, W - 6, 6.5, PZ + 44, 2.6));
  part(box(16, 2.5, PZ - 3, 24, 7, PZ + 3, 1.6));
  const arm = solid(g), roll = solid(g);
  part(box(W - 2, -2, 3, W + 2, 2, TOP, 1.4));
  rest(W);
  part(box(-14, 3, TOP - 6, W + 14, 7, TOP - 2, 1.6));
  roll.sil.classList.add("hi");

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  const draw = () => {
    if (Math.abs(sp.x - drawn) < 0.02) return;
    drawn = sp.x;
    const a = rad(sp.x), d = [0, Math.sin(a), -Math.cos(a)], n = [0, Math.cos(a), Math.sin(a)], pv = [W / 2, 5, PZ];
    put(arm, slab(P, add(pv, d, ARM / 2), [X, d, n], [1.6, ARM / 2, 1.6], 1.2));
    put(roll, slab(P, add(pv, d, ARM), [X, d, n], [11, 4, 4], 3.8));
  };
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let over = false, y = 0;
    if (p) { const w = unproj(C, p[0], p[1], PZ); y = w[1]; over = Math.abs(w[0] - W / 2) < 70 && y > -60 && y < 80; }
    sp.t = over ? MAX * clamp((y - 4) / 34, 0, 1) : REST;
    read.textContent = over ? Math.round(sp.t) + "°" : "rest";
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
  name: "powertower",
  means: "A power tower: the knee-raise lever under the back pad swings up toward the pointer, and the read-out gives its angle.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[174, 176], [190, 150], [160, 200], null],
  mount,
});

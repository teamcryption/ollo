/**
 * Ribbon microphone: a pill-shaped ribbon mic with a slatted grille, held in
 * a U yoke on pivot knobs, on a stem over a heavy round base. The pointer is
 * where the voice is: the mic tilts in its yoke toward it on a spring, front
 * or back. At rest it leans a little forward, the body bright. The slider is
 * how quickly it follows.
 *
 * The pattern: one continuous value (terrain's spring) read from the pointer
 * on a fixed plane through the pivot.
 */
const { Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, seg, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const PZ = 96, AW = 13, MAX = 40, REST = 14;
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
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-20, -20, 0], [20, 20, 0], [20, -20, 0], [-20, 20, 0], [-19, 0, PZ + 24], [19, 0, PZ + 24], [0, -20, PZ + 18], [0, 20, PZ + 18]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, z0, x1, y1, z1, r) => slab(P, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [X, Y, Z], [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], r);
  const part = (b) => { const s = solid(g); put(s, b); return s; };

  put(solid(g), prism(P, front, circ(20, 48), circ(18.6, 48), 0, 5));
  put(solid(g), prism(P, front, circ(2.4, 20), null, 5, PZ - 34));
  part(box(-AW - 3, -2.2, PZ - 35, AW + 3, 2.2, PZ - 31, 1.6));
  part(box(-AW - 6, -3, PZ - 3, -AW - 3, 3, PZ + 3, 2.6));
  part(box(-AW - 3, -2.2, PZ - 35, -AW, 2.2, PZ + 3, 1.4));
  const body = solid(g), grille = mk("path", { class: "nf lo" }, body.g);
  part(box(AW, -2.2, PZ - 35, AW + 3, 2.2, PZ + 3, 1.4));
  part(box(AW + 3, -3, PZ - 3, AW + 6, 3, PZ + 3, 2.6));
  body.sil.classList.add("hi");

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  const draw = () => {
    if (Math.abs(sp.x - drawn) < 0.02) return;
    drawn = sp.x;
    const b = rad(sp.x), u = [0, Math.sin(b), Math.cos(b)], f = [0, Math.cos(b), -Math.sin(b)], c = [0, 0, PZ];
    const s = slab(P, c, [X, f, u], [AW - 1.5, 7, 23], 7);
    put(body, { sil: s.sil, crease: "" });
    let d = "";
    for (let k = -4; k <= 4; k++) { const m = add(add(c, f, 7), u, k * 4.2); d += seg(P(...add(m, X, -7.5)), P(...add(m, X, 7.5))); }
    const band = add(c, u, 0);
    d += seg(P(...add(add(band, f, 7), X, -AW + 1.5)), P(...add(add(band, f, 7), X, AW - 1.5)));
    grille.setAttribute("d", d);
  };
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let over = false, y = 0;
    if (p) { const w = unproj(C, p[0], p[1], PZ); y = w[1]; over = Math.abs(w[0]) < 60 && Math.abs(y) < 70; }
    sp.t = over ? MAX * clamp(y / 36, -1, 1) : REST;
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
  name: "ribbonmic",
  means: "A ribbon microphone in its yoke: the mic tilts toward the pointer, front or back, and the read-out gives the angle.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[165, 98], [233, 66], [200, 110], null],
  mount,
});

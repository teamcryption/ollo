/**
 * Riad: a Moroccan courtyard house cut open, two ranges of pointed arches
 * under a toothed parapet, a pool with a fountain and orange trees in the
 * court. A cloth hangs in folds from two sloping rails; its front bar, bright,
 * follows the pointer out over the court. At rest it is a third drawn. The
 * slider is how far the cloth may run.
 *
 * The pattern: one spring where the pointer is, shared by a row of folds.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, seg, unproj,
  spring, stepS, disposer, mk, place, pointer, put, register, solid,
} = HL;

const W = 112, T = 14, H = 74, N = 8, X0 = 7, X1 = 105, RUN = 104, REST = 0.3;
const railZ = (y) => lerp(70, 33, y / 108);
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.64);
  fit(C, [[-T, W, -4], [W, -T, -4], [W, W, -4], [-T, -T, H + 6]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls = "nf lo", p = g) => mk("path", { d, class: cls }, p);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8, p = g) => { const s = solid(p), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const cyl = (x, y, r, z0, z1, b = 0.8) => put(solid(g), prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));

  // the slab and the two ranges, one L
  box(-T, -T, W, W, -4, 0, 3, 1.4);
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, W, 0), P(-T, W, 0), P(-T, W, H)], Array(8).fill(2), 3)),
    crease: open([P(W - 1, -1, H), P(-1, -1, H), P(-1, W - 1, H)]) + seg(P(0, 0, 0), P(0, 0, H - 1)),
  });
  // pointed arches on either face: centre c, half width w, floor z0, springing zs, depth d
  const face = [(s, z) => P(s, 0, z), (s, z) => P(0, s, z)];
  const arch = (Q, c, w, z0, zs, d) => {
    const e = w * 0.4, R = w + e, top = (s) => zs + Math.sqrt(Math.max(0, R * R - (e + Math.abs(s - c)) ** 2));
    const pts = [[c - w, z0]];
    for (let k = 0; k <= 16; k++) { const s = c - w * Math.cos((k / 16) * Math.PI); pts.push([s, top(s)]); }
    pts.push([c + w, z0]);
    line(poly(pts.map(([s, z]) => Q(s, z))), "");
    if (d) line(open([Q(c - w + d, top(c - w + d)), Q(c - w + d, z0 + 0.816 * d), Q(c + w, z0 + 0.816 * d)]));
  };
  for (const Q of face) {
    for (const c of [21, 56, 91]) { arch(Q, c, 13, 0, 18, 6); arch(Q, c - 6, 4.6, 43, 49, 0); arch(Q, c + 6, 4.6, 43, 49, 0); }
    line(seg(Q(0, 38.5), Q(W, 38.5)) + seg(Q(0, 36.5), Q(W, 36.5)));
  }
  // the toothed parapet
  for (let k = 0; k < 8; k++) box(8 + k * 13.6, -5, 15 + k * 13.6, -1, H, H + 6, 0.6, 0.6);
  for (let k = 0; k < 8; k++) box(-5, 8 + k * 13.6, -1, 15 + k * 13.6, H, H + 6, 0.6, 0.6);

  // the pool and its fountain
  box(34, 34, 80, 80, 0, 3.4, 3, 1);
  line(poly(ringAt(P, rings(39, 39, 75, 75, 2, 0.5)[0], 3.4)), "");
  line(open([P(39, 75, 1.2), P(39, 39, 1.2), P(75, 39, 1.2)]));
  cyl(57, 57, 3, 1, 9, 0);
  line(poly(hull(ringAt(P, disc(57, 57, 3), 8).concat(ringAt(P, disc(57, 57, 9), 12)))), "sil");
  line(poly(ringAt(P, disc(57, 57, 7.4), 12)));
  // orange trees in square tubs
  const tree = (x, y) => {
    box(x - 6, y - 6, x + 6, y + 6, 0, 8, 1.4, 0.9);
    cyl(x, y, 1.1, 8, 18, 0);
    const c = P(x, y, 24), blob = Array.from({ length: 60 }, (_, i) => { const a = (i / 60) * 2 * Math.PI, r = 17 + 1.3 * Math.cos(7 * a); return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a) * 0.94]; });
    line(poly(blob), "sil");
    for (const [u, v] of [[-7, -5], [5, -8], [1, 1], [9, 3], [-8, 6], [2, 10]]) place(mk("circle", { r: 2, class: "dot m" }, g), [c[0] + u, c[1] + v]);
  };
  tree(20, 20); tree(93, 20); tree(20, 93);
  // what is left of the two near walls, with the way in
  box(0, W - 5, 42, W, 0, 9); box(72, W - 5, W, W, 0, 9); box(W - 5, 0, W, W - 5, 0, 9);
  // the posts, the rails and the cloth
  const cloth = mk("g", {}, svg);
  for (const x of [X0, X1]) box(x - 1.3, 107, x + 1.3, 109.6, 9, 34, 0.6, 0.4);
  const rail = mk("path", { d: seg(P(X0, 0, railZ(0)), P(X0, 108, railZ(108))) + seg(P(X1, 0, railZ(0)), P(X1, 108, railZ(108))), class: "nf" });
  cloth.before(rail);
  const folds = Array.from({ length: N }, () => line("", "", cloth)), bar = line("", "sil hi", cloth);

  const e = spring(REST);
  let last = NaN;
  const B = register(stage, (dt) => {
    const m = stepS(e, dt);
    if (e.x !== last) {
      const step = ((last = e.x) * RUN) / N, sag = clamp(10 - step * 0.55, 3.4, 9);
      const edge = (x, k) => Array.from({ length: 9 }, (_, i) => { const y = 1 + (k + i / 8) * step; return P(x, y, railZ(y) - sag * Math.sin((i / 8) * Math.PI)); });
      folds.forEach((f, k) => f.setAttribute("d", poly(edge(X0, k).concat(edge(X1, k).reverse()))));
      const y = 1 + N * step, [o] = rings(X0 - 3, y - 1.2, X1 + 3, y + 1.2, 1, 0.5);
      bar.setAttribute("d", poly(hull(ringAt(P, o, railZ(y) - 1.4).concat(ringAt(P, o, railZ(y) + 1.4)))));
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    if (!p) { e.t = REST; read.textContent = "rest"; B.wake(); return; }
    // where the pointer meets the sloping plane of the rails
    let y = 50;
    for (let k = 0; k < 12; k++) y = lerp(y, clamp(unproj(C, p[0], p[1], railZ(y))[1], 0, 108), 0.6);
    e.t = clamp(y / RUN, 0.1, reach);
    read.textContent = Math.round(e.t * 100) + "%";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "riadcourtyard",
  means: "A riad cut open around its pool and orange trees: the cloth awning draws out over the court to the pointer.",
  rules: [1, 3, 6, 8],
  range: [0.5, 0.92, 0.96],
  tour: [[200, 190], [150, 150], [230, 120], null],
  mount,
});

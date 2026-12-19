/**
 * Pie iron: a campfire pie iron held level, two square cast pans hinged at
 * their back edge, each on a long rod ending in a wooden handle, the rods
 * crossing at the hinge like tongs. The pointer is how wide the jaws should
 * open: the higher it rises over the iron, the wider the pans part and the
 * handles spread, on a spring. At rest the jaws are a little open, the top
 * pan bright. The slider is how quickly they follow.
 *
 * The pattern: one continuous value (terrain's spring) read from the
 * pointer's screen height, which never moves with the drawing.
 */
const { Cam, clamp, fillet, fit, hull, open, poly, proj, rad, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const PAN = 26, ROD = 58, HAND = 26, MAX = 64, REST = 22;
const T = [0.612, 0.612, 0.5], Y = [0, 1, 0];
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
/** One half of the iron, turned by angle h about the hinge (y axis); side +1 is the top half. */
function half(P, h, side) {
  const e = [Math.cos(h), 0, side * Math.sin(h)], m = [-side * Math.sin(h), 0, Math.cos(h)], o = [0, 0, 0];
  const y = -side * 2.6;
  return {
    pan: slab(P, add(add(o, e, 2 + PAN / 2), m, side * 3), [e, Y, m], [PAN / 2, PAN / 2, 2.6], 2.4),
    rod: slab(P, add(add(add(o, e, -ROD / 2), m, side * 1.4), Y, y), [e, Y, m], [ROD / 2, 1, 1], 0.8),
    hand: slab(P, add(add(add(o, e, -ROD - HAND / 2), m, side * 1.4), Y, y), [e, Y, m], [HAND / 2, 2.4, 2.4], 2.2),
  };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  const ext = [];
  for (const a of [0, MAX]) for (const s of [1, -1]) { const h = rad(a / 2); ext.push([(PAN + 2) * Math.cos(h), 0, s * (PAN + 2) * Math.sin(h) + s * 6], [-(ROD + HAND) * Math.cos(h), 0, -s * (ROD + HAND) * Math.sin(h)]); }
  ext.push([0, -PAN / 2, 0], [0, PAN / 2, 0]);
  fit(C, ext, 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  // paint order: the top half's rod dips below on the handle side, the bottom pan sits under the top pan
  const S = ["uHand", "uRod", "lHand", "lRod", "lPan", "uPan"].reduce((o, k) => ((o[k] = solid(g)), o), {});
  S.uPan.sil.classList.add("hi");

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  const draw = () => {
    if (Math.abs(sp.x - drawn) < 0.02) return;
    drawn = sp.x;
    const h = rad(sp.x / 2), u = half(P, h, 1), l = half(P, h, -1);
    put(S.uHand, u.hand); put(S.uRod, u.rod); put(S.uPan, u.pan);
    put(S.lHand, l.hand); put(S.lRod, l.rod); put(S.lPan, l.pan);
  };
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const y0 = P(PAN / 2, 0, 0)[1], xs = [P(-ROD - HAND, PAN / 2, 0)[0], P(PAN + 2, -PAN / 2, 0)[0]];
  function aim(p) {
    const over = p && p[0] > xs[0] - 20 && p[0] < xs[1] + 30 && p[1] > y0 - 140 && p[1] < y0 + 60;
    sp.t = over ? MAX * clamp((y0 + 20 - p[1]) / 110, 0, 1) : REST;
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
  name: "pieiron",
  means: "A campfire pie iron: its hinged square jaws open toward the pointer as the handles spread, and the read-out gives the angle.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[279, 161], [279, 105], [279, 212], null],
  mount,
});

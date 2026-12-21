/**
 * Pool towel hut: a small hut under a pitched roof on a pool deck, with a
 * serving hatch in its front over a ledge, and rolled towels on two shelves
 * inside. The nearer the pointer comes to the hatch the higher it lifts on
 * its top hinge, showing the towels. At rest the hatch is propped half
 * open, bright. The slider is how far it may lift.
 *
 * The pattern: one part on one spring; the hit is read on the hut's front
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const D = 20, X0 = -18, X1 = 18, Z0 = 12, Z1 = 40, L = Z1 - Z0, T = 1.6, REST = 42;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-40, -8, -3], [44, -8, -3], [-40, 46, -3], [44, 46, -3], [-28, 10, 58], [28, 10, 58], [0, D + L, Z1]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls) => mk("path", { d, class: "nf " + cls }, g);
  const face = (pts, cls, r = 1) => mk("path", { d: poly(fillet(pts.map((q) => P(...q)), pts.map(() => r), 4)), class: cls }, g);
  const box = (x0, y0, z0, x1, y1, z1, r = 1.4, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  // the deck, and the pool's coping let into it at the front
  box(-40, -8, -3, 44, 46, 0, 5, 1.8);
  line(poly(rrect(6, 27, 40, 43, 4, 6).map((q) => P(q.u, q.v, 0))) + poly(rrect(8, 29, 38, 41, 3, 6).map((q) => P(q.u, q.v, 0))), "lo");
  line(open([P(14, 33, 0), P(18, 32, 0), P(22, 33, 0), P(26, 32, 0)]) + open([P(22, 37, 0), P(26, 36, 0), P(30, 37, 0), P(34, 36, 0)]), "lo");
  // the hut's walls, with plank lines on the end
  box(-24, 0, 0, 24, D, 44, 1.6, 1);
  let pl = "";
  for (const z of [8, 16, 24, 32]) pl += seg(P(24, 2, z), P(24, D - 2, z));
  line(pl, "lo");
  // the hatch opening, its depth, two shelves and the rolled towels
  face([[X0, D, Z0], [X1, D, Z0], [X1, D, Z1], [X0, D, Z1]], "", 0.8);
  line(open([P(X0 + 0.3, D - 4, Z0), P(X0 + 0.3, D - 4, Z1 - 0.3), P(X1, D - 4, Z1 - 0.3)]) + seg(P(X0, D, Z1), P(X0 + 0.3, D - 4, Z1 - 0.3)) + seg(P(X0 + 0.3, D - 3, 26), P(X1, D - 3, 26)), "lo");
  const roll = (x, z) => {
    const ring = (r) => circ(r, 20).map((q) => P(x + q.u, D - 1.5, z + q.v));
    mk("path", { d: poly(ring(3.1)) }, g);
    line(poly(ring(1.1)), "lo");
  };
  for (const zb of [Z0, 26]) for (const x of [-13.5, -6.75, 0, 6.75, 13.5]) roll(x, zb + 3.3);
  // the roof: a pitched prism, back slope and ridge seen over the front
  const rp = [[-28, -4, 44], [28, -4, 44], [-28, D + 4, 44], [28, D + 4, 44], [-28, 10, 58], [28, 10, 58]].map((q) => P(...q));
  put(solid(g), { sil: poly(fillet(hull(rp), hull(rp).map(() => 1), 4)), crease: seg(P(-27, 10, 57.4), P(27, 10, 57.4)) + seg(P(27.4, D + 3.4, 44.4), P(27.4, 10, 57.4)) + seg(P(-27, D + 3, 45.4), P(27, D + 3, 45.4)) });
  // the ledge under the hatch, a folded stack on it
  box(-21, D, 10, 21, D + 5, 12, 1, 0.6);
  for (let k = 0; k < 3; k++) box(12 - k * 0.3, D + 0.6, 12 + k * 2.2, 19 - k * 0.3, D + 4.4, 14 + k * 2.2, 0.9, 0.5);

  const hatch = solid(g);
  const sp = spring(REST);
  let drawn = NaN;
  function draw() {
    if (Math.abs(sp.x - drawn) < 0.02) return;
    drawn = sp.x;
    const a = (sp.x * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a);
    const H = (x, u, o) => P(x, D + 0.2 + u * s + o * c, Z1 + 0.4 - u * c + o * s);
    const pts = [];
    for (const x of [X0 - 1, X1 + 1]) for (const u of [0, L + 1]) for (const o of [0, T]) pts.push(H(x, u, o));
    const fr = (u0, u1) => poly([[X0 + 3, u0], [X1 - 3, u0], [X1 - 3, u1], [X0 + 3, u1]].map(([x, u]) => H(x, u, T)));
    const hp = hull(pts);
    put(hatch, { sil: poly(fillet(hp, hp.map(() => 1), 4)), crease: fr(3, L - 2) + seg(H(-4, L - 1, T), H(4, L - 1, T)) });
  }

  const B = register(stage, (d) => { const m = stepS(sp, d); draw(); return m; });
  bag.add(B.unregister);

  let at = null;
  function retarget() {
    sp.t = at ? max * clamp(1.35 - Math.hypot(at[0], (at[1] - 26) * 0.8) / 50, 0.25, 1) : REST;
    hatch.sil.classList.add("hi");
    read.textContent = at ? Math.round(10 * clamp((sp.t - 10) / 75, 0, 1)) + " towels" : "rest";
    B.wake();
  }
  // the pointer on the hut's front plane, y = D
  const onFront = ([sx, sy]) => {
    const c = Math.cos(C.az), s = Math.sin(C.az), zf = Math.sqrt(1 - C.k * C.k);
    const x = ((sx - C.ox) / C.S + D * s) / c, Y = x * s + D * c;
    return [x, (Y * C.k - (sy - C.oy) / C.S) / zf];
  };
  bag.add(pointer(stage, { move: (p) => { at = onFront(p); retarget(); }, leave: () => { at = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { max = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "hoteltowel",
  means: "A pool towel hut: the nearer the pointer comes, the higher its hatch lifts on the rolled towels inside.",
  rules: [1, 3, 5, 8],
  range: [50, 80, 88],
  tour: [[200, 160], [150, 140], [250, 190], null],
  mount,
});

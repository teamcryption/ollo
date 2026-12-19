/**
 * Hop back: a domed vessel on four legs, a feed pipe in its crown and a
 * sight glass standing on its near side between two fittings. The pointer
 * is the run-off: the nearer it comes, the more wort and the higher the
 * level climbs the glass. At rest the level stands low in the glass,
 * bright. The slider is how quickly it climbs.
 *
 * The pattern: a continuous value on a spring (terrain); the hit is on a
 * fixed plane through the vessel, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, ringAt, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 18, ZB = 10, ZT = 44, G0 = 15, G1 = 41, REST = 20;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const GX = 16.4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.8);
  fit(C, [[-20, -20, 0], [GX + 3, GX + 3, 0], [20, -20, 0], [-20, 20, 0], [0, 0, 62]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const post = (x, y, r, z0, z1, par = g) => { const s = solid(par); put(s, prism(P, front, disc(x, y, r, 16), disc(x, y, r * 0.6, 16), z0, z1)); return s; };
  for (const [x, y] of [[-10, -10], [10, -10], [-10, 10], [10, 10]]) post(x, y, 1.8, 0, ZB + 1);
  // the vessel: drum and dome in one hull, the seam as its crease
  const vg = mk("g", {}, g);
  const prof = [[R, ZB], [R, ZT], [16, 49], [11, 53], [5, 55]];
  mk("path", { class: "sil", d: poly(hull(prof.flatMap(([r, z]) => ringAt(P, disc(0, 0, r), z)))) }, vg);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(disc(0, 0, R - 0.4), front), ZT)) }, vg);
  post(0, 0, 3, 54, 61);
  // the sight glass on the near side
  post(GX - 2.5, GX - 2.5, 3.4, G0 - 3, G0);
  post(GX - 2.5, GX - 2.5, 3.4, G1, G1 + 3);
  post(GX, GX, 3, G0, G1);
  const lvl = mk("path", { class: "nf hi" }, g), col = mk("path", { class: "nf lo" }, g);
  const glass = disc(GX, GX, 2.2, 16);

  const h = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const v = Math.round(h.x * 100) / 100;
    if (v === last) return;
    last = v;
    const f = ringAt(P, run(glass, front), v);
    lvl.setAttribute("d", open(f) + poly(ringAt(P, glass, v)));
    const a = P(GX - 1.55, GX + 1.55, G0 + 0.5), b = P(GX + 1.55, GX - 1.55, G0 + 0.5);
    const t = [];
    for (let z = G0 + 2; z < v - 1; z += 2) t.push(open(ringAt(P, run(disc(GX, GX, 1.6, 12), front), z)));
    col.setAttribute("d", open([a, P(GX - 1.55, GX + 1.55, v)]) + open([b, P(GX + 1.55, GX - 1.55, v)]) + t.join(""));
  }
  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(s) {
    h.t = s == null ? REST : 23 + s * (G1 - 2 - 23);
    read.textContent = s == null ? "rest" : `${Math.round(200 + s * 1000)} l`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 28), d = Math.hypot(x, y);
      set(d > 72 ? null : clamp(1 - d / 58, 0, 1));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { h.k = 100 * v; h.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "hopback",
  means: "A brewery hop back on legs: the nearer the pointer, the more wort runs in and the higher the level climbs its sight glass.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 200], [200, 170], [250, 200], null],
  mount,
});

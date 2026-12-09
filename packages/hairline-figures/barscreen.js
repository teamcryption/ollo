/**
 * Barscreen: a water intake bar screen, a row of upright bars standing on a
 * concrete sill between two posts under a head beam, with a rake hung on two
 * chains in front of the bars and a clump of debris on its tine bar. The
 * pointer's height over the screen is where the rake should be: it climbs
 * the bars on a spring and lifts the debris with it. At rest the rake waits a
 * little above the sill, bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous level (terrain's spring, on one height); the hit
 * reads the screen against the bars' rest span, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XB = 40, ZS = 6, ZT = 74, NB = 9, REST = 0.22, METRES = 4;
const BARX = Array.from({ length: NB }, (_, i) => -32 + i * 8);
const disc = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-XB - 10, -12, 0], [XB + 10, 14, 0], [XB + 10, -12, 0], [-XB - 10, 14, 0], [-XB - 8, 0, ZT + 6], [XB + 8, 0, ZT + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, parent = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(parent); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // the sill, the far post, the bars far to near, the near post, the head beam
  box(-XB - 10, -12, XB + 10, 14, 4, 1.6, 0, ZS);
  box(-XB - 6, -4, -XB, 4, 1.5, 0.6, ZS, ZT);
  for (const x of BARX) box(x - 1.6, -1.6, x + 1.6, 1.6, 0.8, 0.4, ZS, ZT - 2);
  box(XB, -4, XB + 6, 4, 1.5, 0.6, ZS, ZT);
  box(-XB - 8, -6, XB + 8, 6, 2.5, 1, ZT, ZT + 6);

  // the rake: two chains from the beam, the tine bar, and the debris on it
  const chains = mk("path", { class: "nf lo" }, g);
  const rake = solid(g), clump = mk("path", { class: "nf" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw(v) {
    const z = ZS + 4 + v * (ZT - ZS - 16);
    if (z === last) return;
    last = z;
    chains.setAttribute("d", seg(P(-XB + 3, 5, ZT), P(-XB + 3, 5, z + 3)) + seg(P(XB - 3, 5, ZT), P(XB - 3, 5, z + 3)));
    const [o, i] = rings(-XB + 1, 2.5, XB - 1, 7.5, 1.6, 0.6);
    put(rake, prism(P, front, o, i, z, z + 3.5));
    const pts = [];
    for (const [x, y, r, dz] of [[2, 5, 5, 0], [10, 5, 7.5, 1.5], [19, 5, 5, 0.5], [9, 5, 4, 8], [15, 5, 3, 6]]) pts.push(...ringAt(P, disc(x, y, r), z + 3.5 + dz));
    clump.setAttribute("d", poly(hull(pts)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: the bars' rest span on screen, bottom to top
  const yb = P(0, 0, ZS + 4)[1], yt = P(0, 0, ZT - 12)[1], xl = P(-XB - 6, 0, 0)[0] - 6, xr = P(XB + 6, 0, 0)[0] + 6;
  function hit([sx, sy]) {
    if (sx < xl || sx > xr || sy < P(-XB, 0, ZT + 8)[1] - 10 || sy > P(XB, 14, 0)[1] + 10) return null;
    return clamp((yb - sy) / (yb - yt), 0, 1);
  }
  function setLevel(v) {
    sp.t = v ?? REST;
    rake.sil.classList.add("hi");
    read.textContent = v == null ? "rest" : (v * METRES).toFixed(1) + " m";
    B.wake();
  }
  setLevel(null);
  bag.add(pointer(stage, { move: (p) => setLevel(hit(p)), leave: () => setLevel(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "barscreen",
  means: "A water intake bar screen: the rake climbs the bars to the pointer's height and lifts the debris off the screen.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[201, 200], [201, 142], [201, 100], null],
  mount,
});

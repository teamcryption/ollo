/**
 * Kitchen layout: the corner of a kitchen, cut open. Counters run along both
 * walls, with a sink under the window, a hob under its hood, and a tall
 * fridge closing the run. The island stands loose on the floor: it slides to
 * the pointer and leaves a dashed outline where it stood. The read-out is the
 * walkway left between the island and the nearest counter. The slider is how
 * quickly the island follows.
 *
 * The pattern: a continuous place (two springs); the hit is on a fixed plane.
 */
const {
  Cam, clamp, circ, facing, fillet, fit, hull, open, poly, prism, proj, rad, ringAt, rings, rrect, run, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The room's camera and its few builders: a box, an L-shaped solid, marks on a wall or a top. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const soft = (pts, r) => fillet(pts, pts.map(() => r), 3);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  // an L in plan, its outer corner at (x0, y0), both arms t thick
  const ell = (p, x0, y0, x1, y1, t, z0, z1, b = 0.9) => {
    const s = solid(p), i = t - b;
    const c = [P(x1 - b, y0 + b, z1), P(x1 - b, y0 + i, z1), P(x0 + i, y0 + i, z1), P(x0 + i, y1 - b, z1), P(x0 + b, y1 - b, z1)];
    put(s, {
      sil: poly(soft([P(x0, y0, z1), P(x1, y0, z1), P(x1, y0, z0), P(x1, y0 + t, z0), P(x0 + t, y0 + t, z0), P(x0 + t, y1, z0), P(x0, y1, z0), P(x0, y1, z1)], 2.4)),
      crease: open(fillet(c, [0, 2, 2, 2, 0], 3)),
    });
    return s;
  };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  // an opening in the wall y = y, its far edge d behind the face
  const hole = (p, y, x0, z0, x1, z1, d) => {
    line(p, fy(y, x0, z0, x1, z1), "");
    line(p, open([P(x0 + d, y, z1), P(x0 + d, y, z0 + 0.816 * d), P(x1, y, z0 + 0.816 * d)]));
  };
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const walls = ell(g, -T, -T, W, D, T, 0, H);
  // the world x under a screen point, on the wall plane y = y
  const wallX = (p, y) => (p[0] - C.ox) / C.S / Math.SQRT1_2 + y;
  return { C, P, front, g, soft, line, box, ell, fy, fx, top, hole, walls, wallX };
}

const N = 100, H = 52, CD = 18, CH = 22, IW = 38, ID = 19, REST = [52, 33];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, front, g, line, box, ell, fy, fx, top, hole } = kit(svg, 2.12, N, N, H);
  hole(g, 0, 28, 28, 64, 46, 4);
  line(g, seg(P(46, 0, 28), P(46, 0, 46)));

  ell(g, 0, 0, 78, 96, CD, 0, CH);
  // doors and drawers along both fronts, under the worktop
  let d = "";
  for (const x of [21, 40, 59]) d += fy(CD, x, 3, x + 17, CH - 3.4) + seg(P(x + 6, CD, CH - 6), P(x + 11, CD, CH - 6));
  for (const y of [21, 73]) d += fx(CD, y, 3, y + 19, CH - 3.4) + seg(P(CD, y + 7, CH - 6), P(CD, y + 12, CH - 6));
  d += fx(CD, 43, 3, 70, CH - 3.4) + fx(CD, 46.5, 5, 66.5, 13) + seg(P(CD, 47, 15.6), P(CD, 66, 15.6));
  line(g, d);
  // the sink and its tap, the hob's four rings
  line(g, top(CH, 34, 4, 58, 14.5, 2.5), "");
  line(g, open([P(38.5, 4.4, CH), P(38.5, 4.4, CH - 2), P(57.6, 4.4, CH - 2)].slice(1)));
  line(g, open(fillet([P(46, 2.4, CH), P(46, 2.4, CH + 8), P(46, 8, CH + 8), P(46, 8, CH + 5.5)], [0, 4, 4, 0], 4)), "nf sil");
  line(g, top(CH, 2.5, 44, 15.5, 69, 1.5));
  for (const [x, y, r] of [[6, 50.5, 2.4], [12, 50.5, 2], [6, 62.5, 2], [12, 62.5, 2.6]]) line(g, poly(ringAt(P, disc(x, y, r, 24), CH)), "nf");
  box(g, 0, 51, 7, 62, 38, H - 1);
  box(g, 0, 43, 13, 70, 35, 38.5);

  box(g, 79, 0, 98, CD + 1, 0, 45, 1.6, 1);
  line(g, seg(P(80, CD + 1, 28), P(97, CD + 1, 28)) + seg(P(82, CD + 1, 31), P(82, CD + 1, 39)) + seg(P(82, CD + 1, 15), P(82, CD + 1, 25)));

  // where the island stood, painted before it
  line(g, top(0, REST[0] + 2.5, REST[1] + 2.5, REST[0] + IW - 2.5, REST[1] + ID - 2.5, 1.2), "nf dash");
  const isl = mk("g", {}, g), [x0, y0] = REST;
  box(isl, x0 + 1.5, y0 + 1.5, x0 + IW - 1.5, y0 + ID - 1.5, 0, CH - 2, 1.2, 0.8);
  let f = "";
  for (const k of [0, 1, 2]) f += fy(y0 + ID - 1.5, x0 + 3.5 + k * 10.7, 3, x0 + 13 + k * 10.7, CH - 5);
  line(isl, f);
  const slab = box(isl, x0, y0, x0 + IW, y0 + ID, CH - 2, CH + 1, 1.8, 1);
  slab.sil.classList.add("hi");
  // a bowl on the island
  const bx = x0 + 25, by = y0 + 9;
  line(isl, poly(hull(ringAt(P, disc(bx, by, 2.6), CH + 1).concat(ringAt(P, disc(bx, by, 5.6), CH + 5)))), "sil");
  line(isl, poly(ringAt(P, disc(bx, by, 4.6), CH + 5)));

  const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
  const X = spring(x0, opt(value)), Y = spring(y0, opt(value)), O = P(0, 0, 0);
  let last = "";
  const B = register(stage, (dt) => {
    const a = stepS(X, dt), b = stepS(Y, dt), q = P(X.x - x0, Y.x - y0, 0);
    const t = `translate(${(q[0] - O[0]).toFixed(2)} ${(q[1] - O[1]).toFixed(2)})`;
    if (t !== last) isl.setAttribute("transform", last = t);
    return a || b;
  });
  bag.add(B.unregister);

  function aim(p) {
    const w = p && unproj(C, p[0], p[1], CH / 2);
    X.t = w ? clamp(w[0] - IW / 2, CD + 4, N - IW - 3) : x0;
    Y.t = w ? clamp(w[1] - ID / 2, CD + 4, N - ID - 3) : y0;
    read.textContent = w ? Math.round(Math.min(X.t, Y.t) - CD) * 5 + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { Object.assign(X, opt(v)); Object.assign(Y, opt(v)); }, destroy: bag.dispose };
}

hairline({
  name: "kitchenplan",
  means: "A corner kitchen cut open: the island slides across the floor to the pointer, and the walkway to the counter is read out.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[113, 212], [300, 215], [200, 235], null],
  mount,
});

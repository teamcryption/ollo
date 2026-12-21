/**
 * Tempering slab: a thick marble slab on a kitchen base with two doors, a
 * bowl of melted chocolate at its far corner, and a scraper standing across
 * the slab. The scraper pushes a ridge of chocolate ahead of it and leaves a
 * thin spread sheet behind. The pointer's place along the slab is where the
 * scraper goes; the further it spreads, the cooler the chocolate. At rest the
 * scraper is half way, bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous aim on a spring; the hit is on the slab's top
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TOP = 30, XA = -32, XMIN = -16, XMAX = 38, REST = 8;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-50, -30, 0], [50, 30, 0], [50, -30, 0], [-50, 30, 0], [-40, -20, TOP + 10], [XMAX, 0, TOP + 17]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the base: a cabinet with a plinth and two doors on its near face
  const [br, bi] = rings(-44, -25, 44, 25, 3, 1.2);
  const base = solid(g);
  put(base, prism(P, front, br, bi, 3, TOP - 6));
  const [pr] = rings(-42, -23, 42, 23, 2, 0.8);
  put(solid(g), prism(P, front, pr, null, 0, 3));
  g.appendChild(base.g);
  mk("path", { class: "nf lo", d: seg(P(0, 25, 6), P(0, 25, TOP - 9)) + seg(P(-4, 25, 15), P(-4, 25, 19)) + seg(P(4, 25, 15), P(4, 25, 19)) + seg(P(44, 0, 6), P(44, 0, TOP - 9)) }, g);
  // the marble slab, thick, overhanging the base
  const [sr, si] = rings(-50, -30, 50, 30, 3.5, 1.4);
  put(solid(g), prism(P, front, sr, si, TOP - 6, TOP));
  // the bowl of melted chocolate, wider at the top
  const foot = circ(5.5, 28).map((q) => ({ ...q, u: q.u - 40, v: q.v - 20 }));
  const lip = circ(9.5, 28).map((q) => ({ ...q, u: q.u - 40, v: q.v - 20 }));
  const inner = circ(8.3, 28).map((q) => ({ ...q, u: q.u - 40, v: q.v - 20 }));
  const bowl = solid(g);
  bowl.sil.setAttribute("d", poly(hull(ringAt(P, foot, TOP).concat(ringAt(P, lip, TOP + 10)))));
  bowl.cr.setAttribute("d", poly(ringAt(P, inner, TOP + 10)) + open(ringAt(P, run(inner.map((q) => ({ ...q, u: -40 + (q.u + 40) * 0.8, v: -20 + (q.v + 20) * 0.8 })), front), TOP + 8)));

  // the spread sheet, the scraper, and the ridge it pushes
  const sheet = solid(g), blade = solid(g), handle = solid(g), ridge = solid(g);
  blade.sil.classList.add("hi"); handle.sil.classList.add("hi");

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(xs) {
    if (xs === last) return;
    last = xs;
    const w = 15 + 2 * clamp((xs - XMIN) / (XMAX - XMIN), 0, 1);
    const [r1, i1] = rings(XA, -w, xs - 0.5, w, 3, 1);
    put(sheet, prism(P, front, r1, i1, TOP, TOP + 0.8));
    const [r2, i2] = rings(xs - 0.7, -18, xs + 0.7, 18, 0.6, 0.25);
    put(blade, prism(P, front, r2, i2, TOP + 0.4, TOP + 12));
    const [r3, i3] = rings(xs - 2.4, -16.5, xs + 2.4, 16.5, 2.2, 0.8);
    put(handle, prism(P, front, r3, i3, TOP + 12, TOP + 16));
    const h = 2.5 + 1.5 * (1 - clamp((xs - XMIN) / (XMAX - XMIN), 0, 1));
    const [r4, i4] = rings(xs + 0.8, -15, xs + 2.8 + h, 15, 2.4, 0.8);
    put(ridge, prism(P, front, r4, i4, TOP, TOP + h));
  }
  draw(REST);

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function aim(x) {
    sp.t = x == null ? REST : x;
    const f = clamp((sp.t - XMIN) / (XMAX - XMIN), 0, 1);
    read.textContent = x == null ? "rest" : Math.round(46 - 19 * f) + "°C";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TOP);
      if (Math.abs(x) > 56 || Math.abs(y) > 36) return aim(null);
      aim(clamp(x, XMIN, XMAX));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "temperingslab",
  means: "A marble tempering slab: the scraper spreads melted chocolate along the slab, leaving a thin sheet behind it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[251, 162], [222, 150], [196, 140], null],
  mount,
});

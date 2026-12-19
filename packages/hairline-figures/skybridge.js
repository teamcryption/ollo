/**
 * Skybridge: two slim towers of unequal height on one podium, joined by a
 * glazed, braced bridge. The pointer sets the height of
 * the bridge: it rides the rails on the towers up and down
 * on a spring. At rest it joins them two thirds of the way up, bright. The
 * slider is how quickly it follows.
 *
 * The pattern: a continuous height (one spring), read straight off the
 * pointer's height on screen, where nothing moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, run, seg,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const GA = 28, GB = 84, HA = 128, HB = 108, Y0 = 4, Y1 = 24, BH = 17, LO = 22, HI = 86, REST = 78, FL = 8;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.6);
  fit(C, [[-8, 42, -4], [120, -8, -4], [120, 42, -4], [0, 0, HA], [14, 14, HA + 24]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const taper = (p, lo, hi, z0, z1, inner) => put(solid(p), {
    sil: poly(hull(ringAt(P, lo, z0).concat(ringAt(P, hi, z1)))), crease: inner ? open(ringAt(P, run(inner, front), z1)) : "",
  });
  const disc = (x, y, r) => circ(r, 28).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  // a band of window floors round a tower's two near faces
  const floors = (x0, y0, x1, y1, r, z0, z1, step) => {
    const a = run(rrect(x0, y0, x1, y1, r, 6), front);
    let d = "";
    for (let z = z0; z < z1; z += step) d += open(ringAt(P, a, z));
    line(g, d);
  };
  const tree = (x, y) => {
    line(g, seg(P(x, y, 0), P(x, y, 6)), "nf sil");
    put(solid(g), { sil: poly(hull(ringAt(P, disc(x, y, 3), 5).concat(ringAt(P, disc(x, y, 4.6), 9), ringAt(P, disc(x, y, 2), 16)))), crease: "" });
  };

  box(g, -8, -8, 120, 42, -4, 0, 4, 1.6);

  // the far tower: round-cornered, stepped in twice, with a mast
  box(g, -3, -3, GA + 3, 31, 0, 6, 3, 1.4);
  box(g, 0, 0, GA, 28, 6, HA - 14, 7, 1.6);
  floors(0, 0, GA, 28, 7, 22, HA - 18, 16);
  box(g, 4, 4, GA - 4, 24, HA - 14, HA - 5, 6, 1.4);
  box(g, 8, 8, GA - 8, 20, HA - 5, HA, 5, 1.2);
  taper(g, disc(14, 14, 1.4), disc(14, 14, 0.4), HA, HA + 24);
  line(g, seg(P(GA, 9, 8), P(GA, 9, HA - 17)) + seg(P(GA, 19, 8), P(GA, 19, HA - 17)));

  // the bridge: a glazed tube, its braces, its roof
  const tube = solid(g), glass = line(g, "");
  const roof = solid(g);
  for (const s of [tube, roof]) s.sil.classList.add("hi");

  // the near tower: square, with a slanted crown and a door
  box(g, GB - 3, -3, 115, 31, 0, 6, 1.4, 1.2);
  box(g, GB, 0, 112, 28, 6, HB - 12, 1.4, 1.4);
  let fins = "";
  for (const t of [7, 14, 21]) fins += seg(P(GB + t, 28, 9), P(GB + t, 28, HB - 13)) + seg(P(112, t, 9), P(112, t, HB - 13));
  line(g, fins);
  const c = [[GB + 1.5, 1.5], [110.5, 1.5], [110.5, 26.5], [GB + 1.5, 26.5]], zt = [HB + 10, HB + 10, HB - 6, HB - 6];
  put(solid(g), {
    sil: poly(hull(c.map(([x, y]) => P(x, y, HB - 12)).concat(c.map(([x, y], i) => P(x, y, zt[i]))))),
    crease: open([P(110, 2.5, HB + 9), P(110, 26, HB - 6.8), P(GB + 2.5, 26, HB - 6.8)]),
  });
  line(g, open([P(GB + 10, 31, 0), P(GB + 10, 31, 8.4), P(GB + 18, 31, 8.4), P(GB + 18, 31, 0)]) + seg(P(GB + 14, 31, 0), P(GB + 14, 31, 8.4)));
  box(g, GB + 8, 31, GB + 20, 37, 9, 11, 1, 0.7);
  tree(40, 34); tree(56, 34); tree(4, 37);

  function draw(z) {
    const [a, i] = rings(GA, Y0, GB + 1, Y1, 0.6, 0.6);
    put(tube, prism(P, front, a, i, z, z + BH - 3));
    const [ra, ri] = rings(GA, Y0 - 1.4, GB + 1, Y1 + 1.4, 0.8, 1.6);
    put(roof, prism(P, front, ra, ri, z + BH - 3, z + BH));
    let d = seg(P(GA, Y1, z + 2.6), P(GB, Y1, z + 2.6));
    for (let k = 0; k < 7; k++) {
      const x = GA + k * 8;
      d += seg(P(x, Y1, z + 2.6), P(x + 4, Y1, z + BH - 3.6)) + seg(P(x + 4, Y1, z + BH - 3.6), P(x + 8, Y1, z + 2.6));
    }
    glass.setAttribute("d", d);
  }
  const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
  const A = spring(REST, opt(value));
  let last = NaN;
  const B = register(stage, (dt) => {
    const m = stepS(A, dt);
    if (A.x !== last) draw(clamp(last = A.x, LO, HI));
    return m;
  });
  bag.add(B.unregister);

  const g0 = P(56, Y1, 0)[1], per = g0 - P(56, Y1, 1)[1];
  function aim(p) {
    A.t = p ? clamp((g0 - p[1]) / per - BH / 2, LO, HI) : REST;
    read.textContent = p ? "floor " + Math.round(A.t / FL * 2) : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { Object.assign(A, opt(v)); }, destroy: bag.dispose };
}

hairline({
  name: "skybridge",
  means: "Two slim towers joined by a glazed skybridge: the bridge rides up and down between them to the height of the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[192, 220], [192, 165], [192, 115], null],
  mount,
});

/**
 * Hillside house: three flat-roofed levels let into a slope, each stepped
 * forward of the one above so that its roof is that level's terrace, with a
 * railing along the edge. The pointer picks a level: it slides out of the
 * hill like a drawer, and the others follow a little, staggered from it. At
 * rest the middle level stands a little proud, bright. The slider is the
 * stagger.
 *
 * The pattern: one of a few stepped parts; the hit is the nearest resting
 * facade on screen, which never moves.
 */
const {
  Cam, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 92, L = 122, G = 8, H = 18, STEP = 25, HX0 = 14, HX1 = 74, FRONT = 94, FAV = 1;
const REST = [1, 7, 0], TOPZ = G + (FRONT * H) / STEP;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.92);
  fit(C, [[0, 0, 0], [W, 0, 0], [W, L, 0], [0, L, 0], [0, 0, TOPZ], [W, 0, TOPZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const round = (pts, r) => { const h = hull(pts.map((p) => P(...p))); return poly(fillet(h, h.map(() => r), 3)); };
  const g = mk("g", {}, svg);

  // the plot, and the wedge of hill on it
  const [pr, pi] = rings(0, 0, W, L, 5, 1.6);
  put(solid(g), prism(P, front, pr, pi, 0, G));
  const wedge = (x0, x1) => [[x0, 0, G], [x1, 0, G], [x0, FRONT, G], [x1, FRONT, G], [x0, 0, TOPZ], [x1, 0, TOPZ]];
  mk("path", { class: "sil", d: round(wedge(2, W - 2), 3) }, g);

  // a cypress: a tall bud on a short stem
  function tree(x, y, z, h) {
    const [cx, b] = P(x, y, z), k = C.S, p = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, up = (1 - Math.cos(a)) / 2;
      p.push([cx + Math.sin(a) * 4.6 * k * (1 - 0.55 * up), b - (3 + up * h) * k * 0.87]);
    }
    const t = mk("g", {}, g);
    mk("path", { class: "nf", d: seg([cx, b], [cx, b - 3 * k]) }, t);
    mk("path", { class: "sil", d: poly(p) }, t);
    mk("path", { class: "nf lo", d: seg([cx, b - 4 * k], [cx, b - h * 0.55 * k]) }, t);
  }
  const slope = (y) => G + ((FRONT - y) * H) / STEP;
  tree(8, 30, slope(30), 22);
  tree(7, 66, slope(66), 17);

  // the levels, lowest first: each one stands on the roof of the one below
  const levels = [0, 1, 2].map((k) => {
    const yf = FRONT - k * STEP, z0 = G + k * H;
    const el = solid(g), glass = mk("path", { class: "nf" }, el.g), lines = mk("path", { class: "nf lo" }, el.g);
    return { k, yf, yb: yf - STEP, z0, z1: z0 + H, el, glass, lines, rail: null, s: tween(REST[k]), last: NaN };
  });
  // each terrace's railing stands in front of the level above it
  levels.forEach((l) => { l.rail = mk("path", { class: "nf" }, g); });

  // the near flank of the hill, in front of the levels' sides
  mk("path", { class: "fo", d: round(wedge(HX1 + 1, W - 2.6), 1) }, g);
  mk("path", { class: "nf lo", d: seg(P(HX1 + 0.5, FRONT, G), P(HX1 + 0.5, FRONT - 3 * STEP, G + 3 * H)) + seg(P(W - 3, 3, TOPZ - 3), P(W - 3, FRONT - 3, G + 2)) }, g);
  mk("path", { class: "nf sil", d: open([P(W - 2, 1, TOPZ - 1), P(W - 2, 0, G), P(W - 2, FRONT, G)]) }, g);
  tree(84, 56, slope(56), 20);
  tree(84, 84, slope(84), 15);

  function draw(l, s) {
    const y = l.yf + s, { z0, z1 } = l, e = 2.6, pts = [];
    for (const x of [HX0, HX1]) for (const yy of [l.yb, y]) for (const z of [z0, z1]) pts.push([x, yy, z]);
    l.el.sil.setAttribute("d", round(pts, 2));
    l.el.cr.setAttribute("d", open([P(HX0 + 1, y, z1 - e), P(HX1, y, z1 - e), P(HX1, l.yb, z1 - e)]) + open([P(HX0 + 1.5, y - 1.5, z1), P(HX1 - 1.5, y - 1.5, z1), P(HX1 - 1.5, l.yb, z1)]));
    // the glass wall, and a door or a window that differs from level to level
    const q = (a, b, c, d) => poly([P(a, y, c), P(b, y, c), P(b, y, d), P(a, y, d)]);
    const a = HX0 + 5, b = HX1 - 5, zt = z1 - 5, split = [38, 50, 30][l.k];
    l.glass.setAttribute("d", q(a, split - 2, z0 + 1, zt) + q(split + 2, b, z0 + [1, 5, 1][l.k], zt));
    let m = "";
    for (let x = a + 8; x < split - 5; x += 8) m += seg(P(x, y, z0 + 1), P(x, y, zt));
    for (let x = split + 12; x < b - 4; x += 10) m += seg(P(x, y, z0 + [1, 5, 1][l.k]), P(x, y, zt));
    l.lines.setAttribute("d", m);
    let r = "";
    if (l.k < 2) {
      const ry = y - 2.5, x0 = HX0 + 2, x1 = HX1 - 2;
      r = open([P(x0, ry, z1 + 5), P(x1, ry, z1 + 5), P(x1, l.yb + 2, z1 + 5)]);
      for (let i = 0; i <= 6; i++) { const x = x0 + ((x1 - x0) * i) / 6; r += seg(P(x, ry, z1), P(x, ry, z1 + 5)); }
    }
    l.rail.setAttribute("d", r);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const l of levels) {
      const s = tval(l.s, now);
      if (s !== l.last) { draw(l, s); l.last = s; }
      if (!tdone(l.s, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  const mids = levels.map((l) => P((HX0 + HX1) / 2, l.yf, l.z0 + H * 0.7));
  function hit([x, y]) {
    const d = mids.map((m) => Math.hypot((x - m[0]) * 0.5, y - m[1])), i = d.indexOf(Math.min(...d));
    return d[i] < 62 ? i : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    levels.forEach((l, k) => {
      tset(l.s, a < 0 ? REST[k] : [22, 11, 6][Math.abs(k - a)], now, from < 0 ? 0 : Math.abs(k - from) * stag);
      l.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : `level ${a + 1}`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "landscapemodel",
  means: "A split-level house stepping down a hillside: the level under the pointer slides out of the slope, and the others follow a little.",
  rules: [1, 2, 5, 6],
  range: [0, 50, 100],
  tour: [[152, 217], [172, 160], [180, 93], null],
  mount,
});

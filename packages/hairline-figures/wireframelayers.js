/**
 * Wireframe layers: a phone standing in a slotted base, with the three layers
 * of its screen in front of it: the layout boxes, the content cards and the
 * floating controls. The pointer picks a layer along the base: the stack
 * draws apart towards the viewer, widest round the layer picked, staggered
 * from it. At rest the layers stand a little apart, the front one bright. The
 * slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), on tweens. The hit is
 * read on fixed bands along the base, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, proj, rings, prism, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 56, H = 98, T = 5, Z0 = 8, END = 148, M = 7;
const REST = [17, 35, 64], FAV = 2;
// where the three layers stand for each choice
const POSE = [[52, 88, 112], [36, 84, 122], [30, 58, 126]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[-M, -8, 0], [W + M, -8, 0], [-M, END, 0], [W + M, END, 0], [0, 0, Z0 + H], [W, 0, Z0 + H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const face = (ring, y) => ring.map((q) => P(q.u, y, q.v));
  const box = (x0, z0, x1, z1, r) => rrect(x0, z0, x1, z1, r, 4);
  const disc = (x, z, r) => circ(r, 24).map((q) => ({ u: x + q.u, v: z + q.v }));

  const [br, bi] = rings(-M, -8, W + M, END, 7, 2);
  put(solid(g), prism(P, front, br, bi, 0, 5));
  // the two slots the layers run in
  for (const x of [10, W - 10]) mk("path", { d: poly(rrect(x - 1.6, 8, x + 1.6, END - 8, 1.6, 4).map((q) => P(q.u, q.v, 5))), class: "nf lo" }, g);

  /** A thin standing plate, its face at y. */
  const plate = (x0, z0, x1, z1, r, y, t) => {
    const ring = box(x0, z0, x1, z1, r);
    return { sil: poly(hull(face(ring, y - t).concat(face(ring, y)))), crease: poly(face(box(x0 + 1.5, z0 + 1.5, x1 - 1.5, z1 - 1.5, Math.max(1, r - 1.5)), y)) };
  };
  const feet = (y) => [10, W - 10].map((x) => seg(P(x, y, 5), P(x, y, Z0))).join("");

  // the phone: its body, the screen's edge, the speaker slot
  put(solid(g), plate(0, 5, W, 5 + H, 9, T, T));
  mk("path", { d: poly(face(box(4, 10, W - 4, H - 1, 5), T)), class: "nf" }, g);
  mk("path", { d: poly(face(box(W / 2 - 8, H - 7, W / 2 + 8, H - 4, 1.5), T)), class: "nf lo" }, g);

  const x0 = 5, x1 = W - 5, z0 = Z0 + 3, z1 = H - 1;
  const MARKS = [
    // layout: a picture box with its diagonals, two columns
    { main: [box(x0 + 5, 58, x1 - 5, z1 - 6, 2), box(x0 + 5, 18, 26, 52, 2), box(30, 18, x1 - 5, 52, 2)], dim: [[x0 + 6, 59, x1 - 6, z1 - 7], [x0 + 6, z1 - 7, x1 - 6, 59]] },
    // content: three list cards with a round picture and two lines each
    { main: [70, 45, 20].flatMap((z) => [box(x0 + 5, z, x1 - 5, z + 20, 3), disc(19, z + 10, 5)]), dim: [70, 45, 20].flatMap((z) => [[28, z + 13, x1 - 9, z + 13], [28, z + 7, x1 - 14, z + 7]]) },
    // controls: a search bar, a round button, a tab bar with three tabs
    { main: [box(x0 + 5, 80, x1 - 5, 90, 5), disc(x1 - 13, 42, 7.5), box(x0 + 5, 15, x1 - 5, 28, 4), disc(18, 21.5, 2.4), disc(28, 21.5, 2.4), disc(38, 21.5, 2.4)], dim: [[x0 + 11, 85, x1 - 17, 85], [x1 - 16.5, 42, x1 - 9.5, 42], [x1 - 13, 38.5, x1 - 13, 45.5]] },
  ];
  const layers = MARKS.map((m, k) => {
    const grp = mk("g", {}, g), foot = mk("path", { class: "nf" }, grp), el = solid(grp);
    return { m, k, foot, el, main: mk("path", { class: "nf" }, grp), dim: mk("path", { class: "nf lo" }, grp), y: tween(REST[k]), last: NaN };
  });

  function draw(l, y) {
    if (y === l.last) return;
    l.last = y;
    put(l.el, plate(x0, Z0, x1, z1, 6, y, 2));
    l.foot.setAttribute("d", feet(y - 1));
    l.main.setAttribute("d", l.m.main.map((r) => poly(face(r, y))).join(""));
    l.dim.setAttribute("d", l.m.dim.map(([a, b, c, d]) => open([P(a, y, b), P(c, y, d)])).join(""));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const l of layers) { draw(l, tval(l.y, now)); if (!tdone(l.y, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // fixed bands across the drawing: the stack's back, middle and front
  const cuts = [P(W / 2, 48, 0)[0], P(W / 2, 92, 0)[0]];
  const left = P(-M, END, 0)[0], right = P(W + M, -8, 0)[0], top = P(0, 0, Z0 + H)[1], low = P(W + M, END, 0)[1];
  const hit = ([sx, sy]) => (sx < left || sx > right || sy < top || sy > low ? -1 : sx > cuts[0] ? 0 : sx > cuts[1] ? 1 : 2);

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    layers.forEach((l, k) => {
      tset(l.y, a < 0 ? REST[k] : POSE[a][k], now, from < 0 ? 0 : Math.abs(k - from) * stag);
      l.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : POSE[a][a] + " px";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "wireframelayers",
  means: "A phone and the three layers of its screen: the layer under the pointer draws away from the stack, and the others spread round it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[231, 108], [185, 150], [120, 215], null],
  mount,
});

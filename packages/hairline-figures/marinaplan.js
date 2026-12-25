/**
 * Marina layout: a block of water with a quay along its back, three pontoons
 * standing off it like the teeth of a comb, and a mole with a beacon in front.
 * Six boats use the berths between the teeth. The pointer picks a berth: its
 * boat slides in to the quay and the others drop back toward the open water,
 * further the further off they are, staggered from it. At rest one boat is
 * on its way in, bright. The slider is the stagger.
 *
 * The pattern: one of many in a row (riffle); the hit is on the water at rest.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, ringAt, rings, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 138, D = 116, QY = 17, FW = 6, FX = [23, 69, 115], OUT = 40, FAV = 3;
const BX = FX.flatMap((x) => [x - 12.5, x + 12.5]), REST = [2, 9, 0, 27, 3, 14], Y0 = 37;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.68);
  fit(C, [[0, 0, -8], [W, D, -8], [W, 0, -8], [0, D, -8], [16, 6, 26]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => { const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const cyl = (par, x, y, r, z0, z1, b = 0.6) => { const c = (q) => circ(q, 24).map((s) => ({ ...s, u: s.u + x, v: s.v + y })); put(solid(par), prism(P, front, c(r), c(r - b), z0, z1)); };
  const face = (par, pts, cls = "", r = 0.8) => { const q = pts.map((p) => P(...p)); return mk("path", { class: cls, d: poly(fillet(q, q.map(() => r), 3)) }, par); };
  box(g, 0, 0, W, D, -8, 0, 5, 2);
  mk("path", { class: "nf lo", d: [[8, 88, 22], [44, 100, 18], [86, 92, 14], [116, 84, 16], [40, 30, 8], [86, 32, 8]].map(([x, y, l]) => open([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => P(x + l * i / 8, y + Math.sin(i * 1.5) * 1.2, 0)))).join("") }, g);

  // the quay, with the harbour office and two lamps on it
  box(g, 0, 0, W, QY, 0, 4, 3, 1.2);
  const x0 = 34, x1 = 62, y0 = 3, y1 = 14, wz = 15, rz = 23, ym = (y0 + y1) / 2;
  face(g, [[x1, y0, 4], [x1, y1, 4], [x1, y1, wz], [x1, ym, rz], [x1, y0, wz]], "sil");
  face(g, [[x0, y1, 4], [x1, y1, 4], [x1, y1, wz], [x0, y1, wz]], "sil");
  face(g, [[x0 - 2, y1 + 1.6, wz - 2], [x1 + 1.5, y1 + 1.6, wz - 2], [x1 + 1.5, ym, rz + 0.6], [x0 - 2, ym, rz + 0.6]], "sil");
  face(g, [[x0 + 4, y1, 4], [x0 + 9, y1, 4], [x0 + 9, y1, 11], [x0 + 4, y1, 11]], "nf lo", 0.5);
  face(g, [[x0 + 13, y1, 7], [x0 + 24, y1, 7], [x0 + 24, y1, 11], [x0 + 13, y1, 11]], "nf lo", 0.5);
  for (const x of [8, 92, 130]) { mk("path", { class: "nf", d: seg(P(x, 8, 4), P(x, 8, 20)) }, g); cyl(g, x, 8, 1.8, 20, 22.5, 0.4); }

  const deck = [[-6, 16], [6, 16], [6.6, 3], [5, -8], [0, -18], [-5, -8], [-6.6, 3]];
  const boats = [];
  const boat = (k) => {
    const grp = mk("g", {}, g), el = solid(grp), cab = mk("path", {}, grp), glass = mk("path", { class: "nf lo" }, grp), mast = mk("path", { class: "nf" }, grp);
    return { k, el, cab, glass, mast, y: tween(REST[k]), last: NaN };
  };
  // west to east: everything with the larger x stands in front
  FX.forEach((x, i) => {
    boats.push(boat(2 * i));
    box(g, x - FW / 2, QY - 1, x + FW / 2, 66, 0, 2.6, 1, 0.6);
    mk("path", { class: "nf lo", d: [26, 36, 46, 56].map((y) => seg(P(x - FW / 2 + 0.8, y, 2.6), P(x + FW / 2 - 0.8, y, 2.6))).join("") }, g);
    cyl(g, x, 63, 1.7, 2.6, 10, 0.5);
    boats.push(boat(2 * i + 1));
  });
  // the mole and its beacon
  box(g, 70, D - 12, W - 3, D - 3, 0, 5, 4, 1.4);
  cyl(g, 77, D - 7.5, 3.4, 5, 17, 0.9); cyl(g, 77, D - 7.5, 2.2, 17, 21, 0.6);

  function draw(b, s) {
    if (s === b.last) return;
    b.last = s;
    const X = BX[b.k], Y = Y0 + s, at = (f, z) => deck.map(([u, v]) => P(X + u * f, Y + v * f, z)), rd = (q, r) => poly(fillet(q, q.map(() => r), 4));
    const top = fillet(at(1, 5), deck.map(() => 3), 4);
    b.el.sil.setAttribute("d", poly(hull(top.concat(at(0.84, 0)))));
    b.el.cr.setAttribute("d", rd(at(0.82, 5), 3));
    const lo = rings(X - 4, Y - 5, X + 4, Y + 6, 2, 0.5)[0], hi = rings(X - 3.2, Y - 2, X + 3.2, Y + 5.6, 1.6, 0.5)[0];
    b.cab.setAttribute("d", poly(hull(ringAt(P, lo, 5).concat(ringAt(P, hi, 10)))));
    b.glass.setAttribute("d", poly(ringAt(P, rings(X - 2.4, Y - 1.2, X + 2.4, Y + 4.8, 1.2, 0.4)[0], 10)));
    if (b.k % 3 === 1) b.mast.setAttribute("d", seg(P(X, Y - 3, 10), P(X, Y - 3, 38)) + seg(P(X, Y - 3, 14), P(X, Y + 13, 14)) + seg(P(X, Y - 3, 38), P(X, Y + 15, 6)));
  }

  const B = register(stage, (_dt, now) => { let mv = false; for (const b of boats) { draw(b, tval(b.y, now)); if (!tdone(b.y, now)) mv = true; } return mv; });
  bag.add(B.unregister);
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 3);
    if (x < 0 || x > W || y < 0 || y > D) return -1;
    const ds = BX.map((b) => Math.abs(b - x));
    return ds.indexOf(Math.min(...ds));
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    boats.forEach((b, k) => {
      const d = Math.abs(k - a);
      tset(b.y, a < 0 ? REST[k] : d === 0 ? 0 : Math.min(OUT, 20 + 8 * d), now, from < 0 ? 0 : Math.abs(k - from) * stag);
      b.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "berth " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "marinaplan",
  means: "A marina laid out as a comb of pontoons: the boat at the pointer's berth slides in and the others drop back to open water.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[153, 122], [230, 165], [294, 194], null],
  mount,
});

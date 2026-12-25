/**
 * Brand identity: a stationery set laid out on one presentation board: a paper
 * carrier bag with rope handles, a lidded cup, a letterhead with a stack of
 * cards on it, all wearing the same ring mark, and a swatch fan riveted at the
 * near corner. The pointer's angle about the rivet opens the fan: its last
 * card follows the pointer, the others spread evenly under it. At rest the fan
 * is a third open, its top card bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous aim (terrain's spring) about a pivot; the hit is
 * on the board's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const W = 112, D = 100, T = 4, N = 8, LEN = 54, HW = 8.5, PX = 96, PY = 84, A0 = 184, MIN = 8, MAX = 98, REST = 40;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[0, 0, 0], [W, 0, 0], [0, D, 0], [W, D, 0], [12, 12, 60]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [a, i] = rings(x0, y0, x1, y1, r, b), s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const line = (d, cls = "nf lo") => mk("path", { class: cls, d }, g);
  const ringOn = (f, u, v, r) => poly(circ(r, 28).map((q) => P(...f(u + q.u, v + q.v)))) + poly(circ(r * 0.45, 18).map((q) => P(...f(u + q.u, v + q.v))));

  box(0, 0, W, D, 6, 1.6, 0, T);
  // the carrier bag: its far handle, the body with a folded side, the mark, its near handle
  const BX = [10, 46], BY = [9, 27], BZ = 48, handle = (y) => {
    const p = [];
    for (let i = 0; i <= 20; i++) { const a = Math.PI * (1 - i / 20); p.push(P(28 + 8 * Math.cos(a), y, BZ - 1 + 12 * Math.sin(a))); }
    return open(p);
  };
  line(handle(BY[0] + 1.5));
  box(BX[0], BY[0], BX[1], BY[1], 1.2, 1, T, BZ);
  line(seg(P(BX[1], 18, BZ - 1), P(BX[1], 18, 17)) + open([P(BX[1], BY[1] - 1, 8), P(BX[1], 18, 17), P(BX[1], BY[0] + 1, 8)]));
  line(ringOn((u, v) => [u, BY[1], v], 28, 25, 9));
  line(handle(BY[1]), "nf");
  // the cup: a tapered body, a sleeve with the mark, a stepped lid
  const CX = 91, CY = 19, cr = (r, n = 44) => circ(r, n).map((q) => ({ ...q, u: q.u + CX, v: q.v + CY }));
  const taper = (r0, r1, z0, z1) => put(solid(g), { sil: poly(hull(ringAt(P, cr(r0), z0).concat(ringAt(P, cr(r1), z1)))), crease: open(ringAt(P, run(cr(r1 - 0.8), front), z1)) });
  taper(8, 11, T, 32);
  taper(9.6, 11.2, 13, 25);
  put(solid(g), prism(P, front, cr(12), cr(10.8), 32, 35));
  put(solid(g), prism(P, front, cr(10), cr(8.8), 35, 38.5));

  // the letterhead with its mark and lines, and a fanned pile of cards on it
  box(7, 38, 42, 92, 1, 0.8, T, T + 1);
  const flat = (z) => (u, v) => [u, v, z];
  line(ringOn(flat(T + 1), 15, 46, 4.4) + [58, 63, 68].map((v) => seg(P(12, v, T + 1), P(36, v, T + 1))).join(""));
  [[14, 74, 0], [15.5, 75.5, 1], [13.6, 74.6, 2], [15, 76, 3]].forEach(([x, y, i]) => box(x, y, x + 24, y + 14, 1, 0.7, T + 1 + i * 2, T + 3 + i * 2));
  line(ringOn(flat(T + 9), 27, 83, 3.6));

  // the fan: cards about the rivet, bottom to top
  const cards = [];
  for (let i = 0; i < N; i++) cards.push({ s: solid(g), chips: null });
  cards.forEach((c) => { c.chips = mk("path", { class: "nf lo" }, c.s.g); });
  const rivet = flatDot(g, C, 2, "dot m");
  const R0 = rrect(-7, -HW, LEN, HW, 3, 5), R1 = rrect(-6, -HW + 1, LEN - 1, HW - 1, 2.2, 5);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(o) {
    if (Math.abs(o - last) < 0.01) return;
    last = o;
    const gap = 1.7 + (o / MAX) * 1.5;
    cards.forEach((c, i) => {
      const a = (A0 + (o * i) / (N - 1)) * (Math.PI / 180), cs = Math.cos(a), sn = Math.sin(a), z = T + i * gap;
      const tr = (r) => r.map((q) => ({ u: PX + q.u * cs - q.v * sn, v: PY + q.u * sn + q.v * cs, nu: q.nu * cs - q.nv * sn, nv: q.nu * sn + q.nv * cs }));
      const at = (u, v) => P(PX + u * cs - v * sn, PY + u * sn + v * cs, z + 1.5);
      put(c.s, prism(P, front, tr(R0), tr(R1), z, z + 1.5));
      c.chips.setAttribute("d", [18, 30, 42].map((u) => seg(at(u, -HW + 1), at(u, HW - 1))).join(""));
    });
    place(rivet, P(PX, PY, T + (N - 1) * gap + 1.5));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let o = null;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], T);
      if (x > -12 && y > -12 && x < W + 12 && y < D + 12) {
        let a = (Math.atan2(y - PY, x - PX) * 180) / Math.PI;
        if (a < 45) a += 360;
        o = clamp(a - A0, MIN, MAX);
      }
    }
    sp.t = o === null ? REST : o;
    cards[N - 1].s.sil.classList.add("hi");
    read.textContent = o === null ? "rest" : Math.round(o) + "°";
    B.wake();
  }
  draw(REST);
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "brandidentity",
  means: "A stationery set on a board: bag, cup, letterhead, cards and a swatch fan that opens to follow the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[40, 198], [196, 190], [260, 241], null],
  mount,
});

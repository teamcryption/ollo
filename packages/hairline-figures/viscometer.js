/**
 * Viscometer: a rotational viscometer, a motor head with a dial on a stand
 * rod, a spindle with a cylindrical bob hanging under it, and a beaker of
 * fluid on the base. The pointer runs a test: the further right across the
 * base, the lower the head slides down the rod and the further the bob turns
 * in the fluid, its notch sweeping round and the dial needle following, on a
 * spring. At rest the bob hangs just over the fluid, bright. The slider is
 * the top of the scale.
 *
 * The pattern: a continuous press read along one axis, pick by screen x.
 */
const {
  Cam, circ, clamp, facing, fit, open, poly, prism, proj, rings, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 6, BY = 4, BR = 14, BT = 40, FZ = 31, H0 = 74, DROP = 24, RX = -20, RY = -15, TOPZ = 124;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 1.95);
  const pts = [[-30, -24, 0], [30, 24, 0], [30, -24, 0], [-30, 24, 0], [RX, RY, TOPZ + 2], [-27, 13, H0 + 22], [17, 13, H0 + 22], [17, -19, H0 + 22]];
  fit(C, pts, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const solidAt = (par) => solid(par);

  let [a, i] = rings(-30, -24, 30, 24, 5, 1.6);
  put(solid(g), prism(P, front, a, i, 0, 5));
  const rodLo = solidAt(g);
  // the beaker, its fluid, the spindle, then the beaker's near wall over it
  const outer = disc(BX, BY, BR), inner = disc(BX, BY, BR - 1.2);
  put(solid(g), prism(P, front, outer, inner, 5, BT));
  mk("path", { d: poly(ringAt(P, inner, FZ)), class: "nf lo" }, g);
  const shaft = mk("path", { class: "nf hi" }, g), bob = solid(g), notch = mk("path", { class: "nf lo" }, g);
  bob.sil.classList.add("hi");
  const fr = run(outer, front), topArc = ringAt(P, fr, BT), botArc = ringAt(P, fr, 5);
  mk("path", { d: poly(topArc.concat(botArc.reverse())), class: "fo" }, g);
  mk("path", { d: open([topArc[0], ...botArc.slice().reverse(), topArc[topArc.length - 1]]), class: "nf sil" }, g);
  const head = solid(g), dial = mk("path", { class: "nf lo" }, g), needle = mk("path", { class: "nf lo" }, g), rodHi = solidAt(g);
  const rod = disc(RX, RY, 2.2, 16), rodIn = disc(RX, RY, 1.6, 16);

  const sp = spring(0);
  let last = NaN;
  function draw(v) {
    const r = Math.round(v * 1000) / 1000;
    if (r === last) return;
    last = r;
    const H = H0 - r * DROP, zb = H - 36;
    put(rodLo, prism(P, front, rod, rodIn, 5, H));
    put(rodHi, prism(P, front, rod, rodIn, H + 22, TOPZ));
    [a, i] = rings(-27, -19, 17, 13, 6, 1.6);
    put(head, prism(P, front, a, i, H, H + 22));
    shaft.setAttribute("d", seg(P(BX, BY, H), P(BX, BY, zb + 9)));
    put(bob, prism(P, front, disc(BX, BY, 4.5, 24), disc(BX, BY, 3.7, 24), zb, zb + 9));
    const th = 0.5 + r * 2.4 * Math.PI, nc = Math.cos(th), ns = Math.sin(th);
    notch.setAttribute("d", nc + ns > 0 ? seg(P(BX + 4.5 * nc, BY + 4.5 * ns, zb + 1.5), P(BX + 4.5 * nc, BY + 4.5 * ns, zb + 7.5)) : "");
    const dc = [-5, H + 11], ring = Array.from({ length: 28 }, (_, k) => { const t = (k / 28) * Math.PI * 2; return P(dc[0] + 6 * Math.cos(t), 13.2, dc[1] + 6 * Math.sin(t)); });
    dial.setAttribute("d", poly(ring));
    const na = Math.PI * (0.85 - r * 0.7);
    needle.setAttribute("d", seg(P(dc[0], 13.3, dc[1]), P(dc[0] + 4.6 * Math.cos(na), 13.3, dc[1] + 4.6 * Math.sin(na))));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const scr = pts.map((q) => P(...q)), xs = scr.map((q) => q[0]), ys = scr.map((q) => q[1]);
  const X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys);
  function hit([sx, sy]) {
    if (sx < X0 - 10 || sx > X1 + 10 || sy < Y0 - 10 || sy > Y1 + 10) return -1;
    return clamp((sx - X0 - 15) / (X1 - X0 - 30), 0, 1);
  }
  let cur = -1;
  function set(p) {
    cur = p;
    sp.t = p < 0 ? 0 : p;
    read.textContent = p < 0 ? "rest" : Math.round(p * top) + " cP";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "viscometer",
  means: "A rotational viscometer: the pointer runs a test, the head slides down its rod and the spindle turns in the fluid.",
  rules: [1, 3, 5, 8],
  range: [100, 1000, 5000],
  tour: [[150, 250], [203, 171], [262, 262], null],
  mount,
});

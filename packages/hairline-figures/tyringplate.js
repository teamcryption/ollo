/**
 * Tyring platform: a round iron plate with a wheel laid flat on it, hub up,
 * and a hot iron tyre hovering over the felloe. A clamp lever on a post at
 * the plate's edge presses the tyre down. The pointer is the hand on the
 * lever: the higher it stands, the further the handle rises and the tyre is
 * pressed down onto the wheel. At rest the tyre sits half on, bright. The
 * slider is how stiff the lever is (a stiffer or softer spring).
 *
 * The pattern: a continuous angle on a spring; the hit reads the pointer
 * against the plate's rest pose, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RP = 46, RW = 30, RT = 31.6, PZ = 18, IN = 12, OUT = 24, PA = -0.52, REST = 14, LO = -10, HI = 42;
const disc = (x, y, r, n = 18) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const rod = (P, a, b, r) => poly(hull(ringAt(P, disc(a[0], a[1], r), a[2]).concat(ringAt(P, disc(b[0], b[1], r), b[2]))));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.65);
  const ux = Math.cos(PA), uy = Math.sin(PA), px = 40 * ux, py = 40 * uy;
  fit(C, [[-RP, -RP, 0], [RP, RP, 0], [RP, -RP, 0], [-RP, RP, 0], [px + 24 * ux, py + 24 * uy, PZ + 18]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(RP, 72), circ(RP - 2, 72), 0, 6));
  // the wheel: felloe, its inner edge, eight spokes and the hub
  put(solid(g), prism(P, front, circ(RW, 64), circ(RW - 1, 64), 6, 10));
  mk("path", { class: "nf lo", d: poly(ringAt(P, circ(RW - 4, 64), 10)) }, g);
  let sp8 = "";
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; sp8 += seg(P(6 * Math.cos(a), 6 * Math.sin(a), 9), P((RW - 4) * Math.cos(a), (RW - 4) * Math.sin(a), 8.5)); }
  mk("path", { class: "nf sil", d: sp8 }, g);
  put(solid(g), prism(P, front, circ(7, 32), circ(5.5, 32), 6, 15));
  // the tyre: its far top edge and its near band
  const tyreBack = mk("path", { class: "nf hi" }, g), tyre = mk("path", { class: "sil hi" }, g);
  const outer = circ(RT, 64), near = run(outer, front), far = run(outer, (q) => !front(q));
  put(solid(g), prism(P, front, disc(px, py, 2.6), null, 6, PZ));
  const lever = mk("path", { class: "sil" }, g), knob = mk("path", { class: "sil" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const th = sp.x;
    if (Math.abs(th - last) < 1e-3) return;
    last = th;
    const t = (th * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
    const inner = [px - IN * c * ux, py - IN * c * uy, PZ - IN * s], hand = [px + OUT * c * ux, py + OUT * c * uy, PZ + OUT * s];
    const z1 = clamp(inner[2] - 1.4, 10, 24), z0 = z1 - 3.6;
    tyreBack.setAttribute("d", open(ringAt(P, far, z1)));
    tyre.setAttribute("d", poly(ringAt(P, near, z1).concat(ringAt(P, near, z0).reverse())));
    lever.setAttribute("d", rod(P, inner, hand, 1.5));
    knob.setAttribute("d", rod(P, hand, [hand[0] + 2.6 * ux, hand[1] + 2.6 * uy, hand[2] + 2.6 * s], 2.6));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const [pvx, pvy] = P(px, py, PZ), [cx, cy] = P(0, 0, 0);
  function aim(p) {
    const on = !!p && Math.abs(p[0] - cx) < 150 && p[1] > cy - 130 && p[1] < cy + 90;
    const th = on ? clamp(LO + ((pvy + 50 - p[1]) / 110) * (HI - LO), LO, HI) : REST;
    sp.t = th;
    read.textContent = on ? Math.round(th) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "tyringplate",
  means: "A wheel on a tyring plate: the higher the pointer, the further the clamp lever rises and presses the tyre onto the wheel.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[300, 230], [300, 150], [300, 80], null],
  mount,
});

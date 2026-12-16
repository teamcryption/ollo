/**
 * Syringe pump: a long rounded pump case with a window on its face and a
 * lead-screw slot along its top, a syringe lying in its cradle, held by a
 * strap, and the pusher block that drives the plunger. The pointer is where
 * the pusher should stand along the case: it slides there on a spring, the
 * plunger rod and stopper move with it, and the read-out gives the volume
 * left in the barrel. At rest the pusher stands part-way, bright.
 * The slider is how far back the pusher may retract.
 *
 * The pattern: a continuous slide on one axis; the hit is on a fixed plane
 * through the barrel's axis.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, r2, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZB = 22, RB = 7, BX0 = -30, BX1 = 14, ROD = 34, PMIN = 16, REST = 30;
const CIRC = circ(1, 28);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let pmax = value;
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[-42, -16, 0], [60, 16, 0], [60, -16, 0], [-42, 16, 0], [56, 0, 34], [-38, 0, ZB + 10]], 200, 172);
  const P = proj(C), front = facing(C);
  const ring = (x, r) => CIRC.map((q) => P(x, r * q.u, ZB + r * q.v));
  const tubeX = (x0, x1, r) => poly(hull(ring(x0, r).concat(ring(x1, r))));
  const g = mk("g", {}, svg);

  // the case: one rounded solid, a window on the face toward us, the slot on top
  const [br, bi] = rings(-40, -16, 58, 16, 5, 1.6);
  const body = solid(g);
  put(body, prism(P, front, br, bi, 0, 14));
  const win = fillet([P(-34, 16, 4), P(-10, 16, 4), P(-10, 16, 11), P(-34, 16, 11)], [1.5, 1.5, 1.5, 1.5]);
  mk("path", { class: "nf lo", d: poly(win) + poly(ringAt(P, rrect(16, -2, 56, 2, 2, 3), 14)) }, body.g);

  // the syringe: tip, barrel with its graduations, the strap, the finger flange
  mk("path", { class: "sil", d: tubeX(-37, BX0, 2) }, g);
  mk("path", { class: "sil", d: tubeX(BX0, BX1, RB) }, g);
  let ticks = "";
  for (let x = -24; x <= 8; x += 8) {
    const a1 = (35 * Math.PI) / 180, a2 = (70 * Math.PI) / 180;
    ticks += seg(P(x, RB * Math.cos(a1), ZB + RB * Math.sin(a1)), P(x, RB * Math.cos(a2), ZB + RB * Math.sin(a2)));
  }
  mk("path", { class: "nf lo", d: ticks }, g);
  mk("path", { class: "sil", d: tubeX(-9, -3, RB + 1.4) }, g);
  const stopEl = mk("path", { class: "nf lo" }, g);
  const fl = rrect(-12, -4.5, 12, 4.5, 3, 4);
  const flat = (x) => fl.map((q) => P(x, q.u, ZB + q.v));
  mk("path", { class: "sil", d: poly(hull(flat(BX1).concat(flat(BX1 + 1.8)))) }, g);

  // what moves: the rod, the thumb press and the pusher block
  const rodEl = mk("path", { class: "sil" }, g), thumbEl = mk("path", { class: "sil" }, g);
  const pusher = solid(g);
  pusher.sil.classList.add("hi");

  const sp = spring(REST);
  let last = NaN;
  function draw(px) {
    if (px === last) return;
    last = px;
    const s = px - ROD, half = [];
    for (let i = 0; i <= 14; i++) { const t = ((-51 + (180 * i) / 14) * Math.PI) / 180; half.push(P(s, RB * Math.cos(t), ZB + RB * Math.sin(t))); }
    stopEl.setAttribute("d", open(half));
    rodEl.setAttribute("d", tubeX(BX1 + 1.8, px - 1.6, 1.8));
    thumbEl.setAttribute("d", tubeX(px - 1.6, px, 6.5));
    const [pr, pi] = rings(px, -11, px + 8, 11, 2.5, 1);
    put(pusher, prism(P, front, pr, pi, 14, 34));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(r2(sp.x)); return m; });
  bag.add(B.unregister);

  function aim(p) {
    if (!p) return null;
    const [x, y] = unproj(C, p[0], p[1], ZB);
    if (Math.abs(y) > 36 || x < -50 || x > 80) return null;
    return clamp(x - 4, PMIN, pmax);
  }
  function target(px) {
    sp.t = px ?? REST;
    read.textContent = px == null ? "rest" : Math.round(((px - ROD - BX0) / (BX1 - BX0)) * 20) + " ml";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => target(aim(p)), leave: () => target(null) }));
  bag.add(() => svg.replaceChildren());
  target(null);
  return { set: (v) => { pmax = v; }, destroy: bag.dispose };
}

hairline({
  name: "syringepump",
  means: "A syringe pump: the pusher block slides along the case to where the pointer is, driving the plunger in or out.",
  rules: [1, 3, 5, 8],
  range: [32, 44, 48],
  tour: [[123, 140], [200, 150], [277, 181], null],
  mount,
});

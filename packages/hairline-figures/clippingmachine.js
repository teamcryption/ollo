/**
 * Clipping machine: a hand-cranked clipper stand, a column on a base with a
 * gearbox on top, a big spoked crank wheel with a handle on its rim, and a
 * flexible shaft looping down to the clipper head on the floor. As the
 * pointer nears, the wheel spins up, more turns the closer it comes, and
 * settles. At rest the wheel stands with its handle up, bright. The slider
 * is the top speed.
 *
 * The pattern: a continuous nearness (a spring on the wheel's angle); the
 * hit is the pointer's distance to the wheel's hub, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const WY = 10, WZ = 46, R = 18, RI = 15.5, REST = 1.9;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let rpm = value;
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[-22, -16, 0], [40, 16, 0], [22, -16, 0], [-22, 16, 0], [0, 0, 74], [-R, WY, WZ + R], [R, WY + 7, WZ - R]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-22, -16, 22, 16, 5, 1.5);
  put(solid(g), prism(P, front, br, bi, 0, 4));
  const [cr, ci] = rings(-3.5, -3.5, 3.5, 3.5, 2.5, 1);
  put(solid(g), prism(P, front, cr, ci, 4, 62));
  const [gr, gi] = rings(-9, -7, 9, 7, 4, 1.3);
  put(solid(g), prism(P, front, gr, gi, 62, 72));
  // the flexible shaft, looping out of the gearbox to the clipper head
  const bz = (t) => { const a = [[9, 0, 68], [34, -2, 78], [44, 4, 34], [33, 8, 6]], u = 1 - t; return [0, 1, 2].map((j) => u * u * u * a[0][j] + 3 * u * u * t * a[1][j] + 3 * u * t * t * a[2][j] + t * t * t * a[3][j]); };
  mk("path", { class: "nf sil", d: open(Array.from({ length: 25 }, (_, i) => P(...bz(i / 24)))) }, g);
  const [hr, hi] = rings(26, 4, 40, 11, 3, 1);
  const head = solid(g);
  put(head, prism(P, front, hr, hi, 0, 6));
  let teeth = "";
  for (let y = 5; y <= 10; y += 1.25) teeth += seg(P(40, y, 1.5), P(42.5, y, 1.5));
  mk("path", { class: "nf lo", d: teeth }, head.g);
  mk("path", { d: poly(hull(circ(2.4, 14).flatMap((q) => [P(q.u, 3.5, WZ + q.v), P(q.u, WY, WZ + q.v)]))) }, g);
  // the wheel: a rim with a hole through it (reversed inner ring), spokes, hub and handle
  const rim = mk("path", { class: "sil" }, g), spokes = mk("path", { class: "nf" }, g);
  const hub = mk("path", {}, g), handle = mk("path", { class: "sil hi" }, g);
  const ring = (r, n, y) => circ(r, n).map((q) => P(q.u, y, WZ + q.v));
  rim.setAttribute("d", poly(ring(R, 48, WY)) + poly(ring(RI, 48, WY).reverse()));
  hub.setAttribute("d", poly(ring(3.2, 16, WY + 0.5)));
  const ang = spring(REST);
  let last = NaN, over = false;

  function draw() {
    if (ang.x === last) return;
    last = ang.x;
    let d = "";
    for (let k = 0; k < 6; k++) {
      const a = ang.x + (k * Math.PI) / 3;
      d += seg(P(3.2 * Math.cos(a), WY, WZ + 3.2 * Math.sin(a)), P(RI * Math.cos(a), WY, WZ + RI * Math.sin(a)));
    }
    spokes.setAttribute("d", d);
    const hx = (R - 1.2) * Math.cos(ang.x), hz = WZ + (R - 1.2) * Math.sin(ang.x);
    handle.setAttribute("d", poly(hull(circ(1.8, 14).flatMap((q) => [P(hx + q.u, WY, hz + q.v), P(hx + q.u, WY + 7, hz + q.v)]))));
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  const O = P(0, WY, WZ);
  function aim(p) {
    const dd = p ? Math.hypot(p[0] - O[0], p[1] - O[1]) : Infinity;
    over = dd < 180;
    const t = over ? clamp(1 - (dd - 20) / 150, 0.1, 1) : 0;
    ang.t = REST - t * (rpm / 60) * Math.PI * 2;
    rim.classList.toggle("hi", over);
    handle.classList.toggle("hi", !over);
    read.textContent = over ? `${Math.round(t * rpm)} rpm` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { rpm = v; }, destroy: bag.dispose };
}

hairline({
  name: "clippingmachine",
  means: "A hand-cranked clipping machine: as the pointer nears, the big spoked crank wheel spins up, faster the closer it comes.",
  rules: [1, 3, 5, 8],
  range: [60, 120, 180],
  tour: [[179, 90], [122, 224], [240, 240], null],
  mount,
});

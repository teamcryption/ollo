/**
 * Roadmarker: a walk-behind line marking cart on a strip of road, a paint
 * tank on a small chassis with two rear wheels and a front caster, a handle
 * sloping back to its grip and a spray gun hung off the near side over the
 * line. The pointer is where along the road the cart should be: it rolls
 * there on a spring, and the painted line runs from the road's start to the
 * gun. At rest the cart stands a third of the way along, the line bright.
 * The slider is how quickly the cart follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (spotlights' spring, on a position); the hit
 * is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -64, X1 = 64, LY = 12, GUN = 6, REST = -18, LO = -48, HI = 50;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[X0, -22, -4], [X1, 22, -4], [X1, -22, 0], [X0, 22, 0], [LO - 30, 0, 40], [HI + 14, 0, 30]], 200, 168);
  const P = proj(C), front = facing(C);
  const o = P(0, 0, 0), ex = P(1, 0, 0), ey = P(0, 1, 0), ez = P(0, 0, 1);
  const r1 = [ex[0] - o[0], ey[0] - o[0], ez[0] - o[0]], r2 = [ex[1] - o[1], ey[1] - o[1], ez[1] - o[1]];
  let V = [r1[1] * r2[2] - r1[2] * r2[1], r1[2] * r2[0] - r1[0] * r2[2], r1[0] * r2[1] - r1[1] * r2[0]];
  if (V[2] < 0) V = V.map((x) => -x);
  /** A ring in the (ax, ay) plane round c, given a thickness ±h along az: silhouette, and the crease on the face towards us. */
  function ext(s, ring, inner, c, ax, ay, az, h) {
    const pt = (q, w) => P(...[0, 1, 2].map((j) => c[j] + q.u * ax[j] + q.v * ay[j] + w * az[j]));
    s.sil.setAttribute("d", poly(hull(ring.map((q) => pt(q, h)).concat(ring.map((q) => pt(q, -h))))));
    const f = az[0] * V[0] + az[1] * V[1] + az[2] * V[2] > 0 ? h : -h;
    s.cr.setAttribute("d", poly(inner.map((q) => pt(q, f))));
    return pt;
  }
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
  const g = mk("g", {}, svg);
  // the road: a long slab, its centre line dashed
  const [rr, ri] = rings(X0, -22, X1, 22, 6, 1.6);
  put(solid(g), prism(P, front, rr, ri, -4, 0));
  mk("path", { class: "nf dash", d: seg(P(X0 + 6, -8, 0), P(X1 - 6, -8, 0)) }, g);
  const line = mk("path", { class: "nf hi" }, g);
  // the cart, back to front: handle, far wheel, chassis, tank, caster, gun, near wheel
  const handle = mk("path", { class: "nf sil" }, g);
  const farW = solid(g), chassis = solid(g), tank = solid(g), lid = solid(g), caster = solid(g), gun = solid(g), nearW = solid(g);
  const spokes = mk("path", { class: "nf lo" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw(x) {
    if (Math.abs(x - last) < 0.01) return;
    last = x;
    const gx = x + GUN;
    line.setAttribute("d", poly([[X0 + 6, LY - 1.6], [gx, LY - 1.6], [gx, LY + 1.6], [X0 + 6, LY + 1.6]].map(([a, b]) => P(a, b, 0.1))));
    handle.setAttribute("d", seg(P(x - 12, 0, 10), P(x - 30, 0, 38)) + seg(P(x - 30, -9, 38), P(x - 30, 9, 38)));
    const wheel = (s, y) => ext(s, circ(6, 28), circ(4, 28), [x - 9, y, 6], X, Z, Y, 1.6);
    wheel(farW, -12);
    const [cr, ci] = rings(x - 14, -9, x + 14, 9, 3, 1);
    put(chassis, prism(P, front, cr, ci, 6, 9));
    const ring = (R, cx) => circ(R, 32).map((q) => ({ ...q, u: q.u + cx, v: q.v }));
    put(tank, prism(P, front, ring(7.5, x - 2), ring(6.5, x - 2), 9, 27));
    put(lid, prism(P, front, ring(3, x - 2), ring(2.2, x - 2), 27, 30));
    ext(caster, circ(3.5, 20), circ(2.2, 20), [x + 11, 0, 3.5], X, Z, Y, 1.2);
    // the gun: an arm out to the near side, and the nozzle over the line
    ext(gun, rrect(-2, -3, 2, 3, 1, 3), rrect(-1.3, -2.3, 1.3, 2.3, 0.5, 3), [gx, LY, 5], X, Z, Y, 2);
    gun.cr.setAttribute("d", gun.cr.getAttribute("d") + seg(P(gx, 9, 7.5), P(gx, LY, 7.5)));
    const pt = wheel(nearW, 12), a = -(x - REST) / 6;
    spokes.setAttribute("d", [0, 1, 2].map((k) => {
      const t = a + (k * 2 * Math.PI) / 3;
      return seg(pt({ u: 0, v: 0 }, 1.6), pt({ u: 3.6 * Math.cos(t), v: 3.6 * Math.sin(t) }, 1.6));
    }).join(""));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  let over = null;
  function retarget() {
    sp.t = over ?? REST;
    read.textContent = over === null ? "rest" : `${((sp.t + GUN - X0 - 6) / 10).toFixed(1)} m`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x > X0 - 20 && x < X1 + 20 && Math.abs(y) < 50 ? clamp(x, LO, HI) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(sp.x);
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "roadmarker",
  means: "A walk-behind line marking cart rolls along the road to the pointer, leaving a bright painted line behind it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[130, 165], [248, 208], [295, 245], null],
  mount,
});

/**
 * Lens clock: a pocket-watch gauge standing on edge, a round case with a dial
 * of ticks either side of zero, and three probe pins out of its top, the
 * middle one sprung. The pointer is the lens's curve: the needle swings on its
 * spring to point at it, clamped to the dial, and the read-out gives diopters.
 * At rest the needle leans a little plus, bright. The slider is how stiff the
 * needle's spring is.
 */
const {
  Cam, circ, clamp, fit, hull, poly, proj, seg, spring, stepS,
  disposer, mk, pointer, register, solid,
} = HL;

const R = 38, Z0 = 46, D = 10, ARC = 2.3, REST = 0.42, N = 64;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.55);
  const at = (t, r, y) => [r * Math.sin(t), y, Z0 + r * Math.cos(t)];
  const ext = [];
  for (let k = 0; k < 16; k++) { const t = (k / 16) * Math.PI * 2; ext.push(at(t, R + 2, 0), at(t, R + 2, -D)); }
  ext.push([0, -D / 2, Z0 + R + 22]);
  fit(C, ext, 200, 166);
  const P = proj(C);
  const ring = (r, y, cx = 0, cz = Z0) => Array.from({ length: N }, (_, k) => { const t = (k / N) * Math.PI * 2; return P(cx + r * Math.sin(t), y, cz + r * Math.cos(t)); });
  const g = mk("g", {}, svg);
  // a vertical pin (a short cylinder from z0 to z1, centred x, y)
  const pin = (x, r, z0, z1) => {
    const s = solid(g), c = circ(r, 20), lo = c.map((q) => P(x + q.u, -D / 2 + q.v, z0)), hi = c.map((q) => P(x + q.u, -D / 2 + q.v, z1));
    s.sil.setAttribute("d", poly(hull(lo.concat(hi))));
    s.cr.setAttribute("d", poly(c.map((q) => P(x + q.u * 0.6, -D / 2 + q.v * 0.6, z1))));
  };
  // the outer pins behind the case's rim, the case, then the middle pin and its collar
  pin(-17, 1.8, Z0 + R - 4, Z0 + R + 14);
  pin(17, 1.8, Z0 + R - 4, Z0 + R + 14);
  const cs = solid(g);
  cs.sil.setAttribute("d", poly(hull([...ring(R + 2, 0), ...ring(R + 2, -D)])));
  cs.cr.setAttribute("d", poly(ring(R, 0)));
  pin(0, 4.5, Z0 + R, Z0 + R + 7);
  pin(0, 1.8, Z0 + R + 7, Z0 + R + 20);
  const ticks = [];
  for (let k = 0; k <= 12; k++) {
    const t = -ARC + (k / 12) * 2 * ARC, L = k % 6 === 0 ? 7 : k % 2 === 0 ? 4 : 2.5;
    ticks.push(seg(P(...at(t, R - 5, 0)), P(...at(t, R - 5 - L, 0))));
  }
  mk("path", { class: "nf sil", d: ticks.join("") }, g);
  mk("path", { class: "nf lo", d: poly(ring(R - 17, 0.1)) }, g);
  const nd = mk("path", { class: "sil hi" }, g);
  const cap = mk("path", { class: "sil" }, g);
  cap.setAttribute("d", poly(Array.from({ length: 20 }, (_, k) => P(...at((k / 20) * Math.PI * 2, 3, 0.6)))));
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-4) return;
    drawn = sp.x;
    const t = sp.x, n = t + Math.PI / 2, w = 2.2;
    const pts = [at(t, R - 6, 0.4), [w * Math.sin(n), 0.4, Z0 + w * Math.cos(n)], at(t + Math.PI, 9, 0.4), [-w * Math.sin(n), 0.4, Z0 - w * Math.cos(n)]];
    nd.setAttribute("d", poly(pts.map((q) => P(...q))));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  const o = P(0, 0, Z0), ex = P(1, 0, Z0), ez = P(0, 0, Z0 + 1);
  const ax = [ex[0] - o[0], ex[1] - o[1]], az = [ez[0] - o[0], ez[1] - o[1]], det = ax[0] * az[1] - ax[1] * az[0];

  let over = false;
  function retarget(p) {
    if (p) {
      const sx = p[0] - o[0], sy = p[1] - o[1];
      const dx = (sx * az[1] - sy * az[0]) / det, dz = (ax[0] * sy - ax[1] * sx) / det, r = Math.hypot(dx, dz);
      over = r < R + 40 && r > 3;
      if (over) sp.t = clamp(Math.atan2(dx, dz), -ARC, ARC);
    } else over = false;
    if (!over) sp.t = REST;
    const d = (sp.t / ARC) * 6;
    read.textContent = over ? `${d >= 0 ? "+" : "−"}${(Math.round(Math.abs(d) * 4) / 4).toFixed(2)} D` : "rest";
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => retarget(p), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "lensclock",
  means: "A lens clock: a watch-like gauge with three probe pins; its needle swings toward the pointer and the read-out gives diopters.",
  rules: [1, 3, 5],
  range: [0.5, 1, 1.6],
  tour: [[146, 111], [250, 150], [200, 100], null],
  mount,
});

/**
 * Dip circle: a graduated brass ring standing upright on a pillar and a round
 * foot, a magnetic needle pivoted at its centre. The pointer is the field: the
 * needle swings in the ring to point along it, on a spring, and the read-out
 * gives the dip below the horizontal. At rest it dips 38°, bright. The slider
 * is how quickly the needle settles.
 *
 * The pattern: a continuous aim in a vertical plane; the hit inverts the
 * ring's own plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const ZC = 74, RO = 44, RI = 37, NL = 32, REST = 38, T = 2.5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-34, -34, 0], [34, 34, 0], [34, -34, 0], [-34, 34, 0], [-RO, 0, ZC + RO], [RO, 0, ZC + RO]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(32, 56), circ(30.5, 56), 0, 6));
  const [cr, ci] = rings(-4, -4, 4, 4, 4, 0.8);
  put(solid(g), prism(P, front, cr, ci, 6, ZC - RO + 2));
  const W = (x, z, y = 0) => P(x, y, z);
  const ring = (r, y, n = 64) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return W(r * Math.cos(t), ZC + r * Math.sin(t), y);
  });
  const area = (p) => p.reduce((s, q, i) => s + q[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * q[1], 0);
  const outer = hull(ring(RO, -T).concat(ring(RO, T)));
  let inner = ring(RI, T);
  if (Math.sign(area(inner)) === Math.sign(area(outer))) inner = inner.reverse();
  mk("path", { class: "sil", d: poly(outer) + poly(inner) }, g);
  let ticks = "";
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r1 = i % 6 ? RO - 3.5 : RO - 1.5;
    ticks += seg(W((RI + 1.5) * c, ZC + (RI + 1.5) * s, T), W(r1 * c, ZC + r1 * s, T));
  }
  mk("path", { class: "nf lo", d: ticks }, g);
  const needle = mk("path", { class: "sil hi" }, g);
  const pin = flatDot(g, C, 1.8, "dot m");
  place(pin, W(0, ZC, 1));
  const ang = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "";

  function draw() {
    const key = ang.x.toFixed(2);
    if (key === last) return;
    last = key;
    const a = (ang.x * Math.PI) / 180, d = [Math.cos(a), -Math.sin(a)], n = [Math.sin(a), Math.cos(a)];
    const pt = (s, w) => W(d[0] * s + n[0] * w, ZC + d[1] * s + n[1] * w, 0);
    needle.setAttribute("d", poly([pt(NL, 0), pt(0, 2.6), pt(-NL, 0), pt(0, -2.6)]));
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  // the ring's plane is flat: invert its projection once
  const O = W(0, ZC), A = W(1, ZC).map((v, i) => v - O[i]), Z = W(0, ZC + 1).map((v, i) => v - O[i]);
  const det = A[0] * Z[1] - A[1] * Z[0];
  function aim(deg) {
    ang.t = deg ?? REST;
    read.textContent = deg == null ? "rest" : `${Math.round(deg)}°`;
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const dx = p[0] - O[0], dy = p[1] - O[1];
      const x = (dx * Z[1] - dy * Z[0]) / det, z = (A[0] * dy - A[1] * dx) / det;
      const r = Math.hypot(x, z);
      if (r < 8 || r > 90) return aim(null);
      aim(clamp((Math.atan2(-z * Math.sign(x || 1), Math.abs(x)) * 180) / Math.PI, -88, 88));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { ang.k = 100 * v; ang.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "dipcircle",
  means: "A dip circle: the magnetic needle swings in its upright graduated ring to point along the pointer, reading the dip.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[247, 102], [140, 190], [260, 200], null],
  mount,
});

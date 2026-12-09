/**
 * Plaster sprayer: a wheeled plaster pump with a flared hopper on top, a
 * push handle, and a hose to a spray gun on a short arm, in front of a wall
 * panel. The pointer on the wall is where to spray: the gun turns to aim
 * there on a spring and the coat on the wall grows out to that point. At
 * rest a part of the wall is coated, bright. The slider is how quickly the
 * gun follows.
 *
 * The pattern: a continuous aim (spotlights' rotated tube); the hit is on
 * the wall's plane, which never moves.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const WY = -40, X0 = -46, Z0 = 4, G = [12, 4, 38], DX = -40, DY = 26, REST = [12, 48], K = 0.0016;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-50, -44, 0], [50, -40, 0], [-50, -44, 76], [50, -44, 76], [4, 66, 0], [20, 57, 47], [-16, 62, 0]], 200, 166);
  const P = proj(C), front = facing(C), Q = (x, y, z) => P(x + DX, y + DY, z);
  const g = mk("g", {}, svg);
  const [wr, wi] = rings(-50, -44, 50, WY, 1.5, 0.6);
  put(solid(g), prism(P, front, wr, wi, 0, 76));
  const coat = mk("path", { class: "nf hi" }, g), spray = mk("path", { class: "nf dash" }, g);
  mk("path", { d: seg(Q(42, 9, 28), P(G[0], G[1], G[2] - 3)), class: "nf" }, g);
  const hose = mk("path", { class: "nf" }, g), gun = mk("path", { class: "sil" }, g), tip = mk("path", { class: "nf lo" }, g);
  const wheel = (y, t) => {
    const a = disc(0, 0, 10, 28).map((q) => Q(24 + q.u, y, 10 + q.v)), b = disc(0, 0, 10, 28).map((q) => Q(24 + q.u, y + t, 10 + q.v));
    mk("path", { d: poly(hull(a.concat(b))) }, g);
    mk("path", { d: poly(disc(0, 0, 3, 12).map((q) => Q(24 + q.u, y + t, 10 + q.v))), class: "nf lo" }, g);
  };
  wheel(4, -3);
  const [br, bi] = rings(4, 8, 44, 32, 5, 1.6);
  put(solid(g), prism(Q, front, br, bi, 10, 28));
  const foot = rrect(9, 12, 39, 28, 4, 4), top = rrect(4, 7, 44, 33, 5, 4), inner = rrect(6, 9, 42, 31, 3, 4);
  put(solid(g), { sil: poly(hull(ringAt(Q, foot, 28).concat(ringAt(Q, top, 46)))), crease: open(ringAt(Q, run(inner, front), 46)) });
  wheel(32, 3);
  mk("path", { d: seg(Q(44, 13, 24), Q(58, 13, 45)) + seg(Q(44, 27, 24), Q(58, 27, 45)), class: "nf" }, g);
  const [hr, hi] = rings(56.4, 10, 59.6, 30, 1.6, 0.5);
  put(solid(g), prism(Q, front, hr, hi, 44, 47));

  const ax = spring(REST[0], { k: 100 * value, c: 18 * Math.sqrt(value) }), az = spring(REST[1], { k: 100 * value, c: 18 * Math.sqrt(value) });
  let lastKey = "", over = null;

  function draw() {
    const x = ax.x, z = az.x, key = x.toFixed(2) + "," + z.toFixed(2);
    if (key === lastKey) return;
    lastKey = key;
    coat.setAttribute("d", poly(fillet([P(X0, WY, Z0), P(x, WY, Z0), P(x, WY, z), P(X0, WY, z)], [3, 3, 3, 3])));
    let d = [x - G[0], WY - G[1], z - G[2]];
    const n = Math.hypot(...d); d = d.map((c) => c / n);
    let u = [d[1], -d[0], 0];
    const un = Math.hypot(...u) || 1; u = u.map((c) => c / un);
    const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
    const ring = (off, r) => Array.from({ length: 20 }, (_, i) => {
      const t = (i / 20) * Math.PI * 2, q = (j) => G[j] + d[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
      return P(q(0), q(1), q(2));
    });
    gun.setAttribute("d", poly(hull(ring(-6, 2.8).concat(ring(14, 1.6)))));
    tip.setAttribute("d", poly(ring(14, 1.6)));
    const N = G.map((c, j) => c + d[j] * 14);
    spray.setAttribute("d", seg(P(...N), P(x, WY, z)));
    const B0 = [24 + DX, 9 + DY, 16], E = G.map((c, j) => c - d[j] * 6), M = [-2, 20, -4];
    const pts = Array.from({ length: 13 }, (_, i) => {
      const t = i / 12, q = (j) => (1 - t) * (1 - t) * B0[j] + 2 * t * (1 - t) * M[j] + t * t * E[j];
      return P(q(0), q(1), q(2));
    });
    hose.setAttribute("d", open(pts));
  }

  const B = register(stage, (dt) => { const a = stepS(ax, dt), b = stepS(az, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget() {
    const [x, z] = over ?? REST;
    ax.t = x; az.t = z;
    read.textContent = over ? ((x - X0) * (z - Z0) * K).toFixed(1) + " m²" : "rest";
    B.wake();
  }

  const O = P(0, WY, 0), ex = P(1, WY, 0), ez = P(0, WY, 1);
  const e1 = [ex[0] - O[0], ex[1] - O[1]], e2 = [ez[0] - O[0], ez[1] - O[1]], det = e1[0] * e2[1] - e1[1] * e2[0];
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const px = sx - O[0], py = sy - O[1];
      const x = (px * e2[1] - py * e2[0]) / det, z = (e1[0] * py - e1[1] * px) / det;
      over = x < -58 || x > 58 || z < -8 || z > 86 ? null : [clamp(x, -30, 46), clamp(z, 20, 72)];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { ax.k = az.k = 100 * v; ax.c = az.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "plasterer",
  means: "A wheeled plaster pump with hopper and hose: its spray gun aims where the pointer is on the wall and lays a coat there.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[288, 132], [205, 81], [295, 201], null],
  mount,
});

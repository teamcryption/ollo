/**
 * Mashrabiya: a lattice window set in a stretch of wall, two latticed leaves
 * hinged at the outer edges over a stone sill. The pointer is a breeze at the
 * window: the leaf on its side swings open toward it, the other leaf only a
 * little, the swing falling off across the window. At rest the left leaf is
 * ajar, bright, the right one barely open. The slider is the widest swing.
 *
 * The pattern: a continuous aim per leaf (springs); the hit is on the wall's
 * plane, which never moves.
 */
const {
  Cam, facing, fit, fillet, poly, prism, proj, rad, rings, seg, clamp, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 72, LW = 35, H = 84, Z0 = 9, Z1 = 9 + H - 2, T = 2.4;
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let A = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-16, -10, 0], [W + 16, 0, 0], [-16, -10, H + 22], [W + 16, 0, H + 22], [-6, 36, Z0], [W + 6, 36, Z0], [-6, 36, Z1]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [wr, wi] = rings(-16, -10, W + 16, 0, 3, 1.5);
  put(solid(g), prism(P, front, wr, wi, 0, H + 22));
  const hole = fillet([P(0, 0, Z0 - 1), P(W, 0, Z0 - 1), P(W, 0, Z1 + 1), P(0, 0, Z1 + 1)], [3, 3, 3, 3]);
  mk("path", { class: "nf lo", d: poly(hole) }, g);
  const [sr, si] = rings(-6, 0, W + 6, 7, 1.5, 0.8);
  put(solid(g), prism(P, front, sr, si, 4, 8));

  // two leaves: hinge, sign of the swing, local footprint
  const leaves = [
    { hx: 1, sg: 1, foot: rings(0, 0, LW, T, 1, 0.6), rest: 26 },
    { hx: W - 1, sg: -1, foot: rings(-LW, 0, 0, T, 1, 0.6), rest: 7 },
  ];
  for (const lf of leaves) {
    lf.grp = mk("g", {}, g);
    lf.s = solid(lf.grp);
    lf.lat = mk("path", { class: "nf lo" }, lf.grp);
    lf.sp = spring(lf.rest);
    lf.drawn = NaN;
  }
  function draw(lf) {
    const th = lf.sp.x;
    if (Math.abs(th - lf.drawn) < 1e-3) return;
    lf.drawn = th;
    const a = rad(th) * lf.sg, c = Math.cos(a), s = Math.sin(a);
    put(lf.s, prism(P, front, turn(lf.foot[0], a, lf.hx, 0.5), turn(lf.foot[1], a, lf.hx, 0.5), Z0, Z1));
    const v = c - s > 0 ? T + 0.05 : -0.05;
    const at = (u, z) => P(lf.hx + u * c - v * s, 0.5 + u * s + v * c, z);
    let d = "";
    for (let i = 1; i < 5; i++) { const u = lf.sg * LW * i / 5; d += seg(at(u, Z0 + 4), at(u, Z1 - 4)); }
    for (let j = 1; j < 9; j++) { const z = Z0 + (Z1 - Z0) * j / 9; d += seg(at(lf.sg * 4, z), at(lf.sg * (LW - 4), z)); }
    lf.lat.setAttribute("d", d);
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const lf of leaves) { if (stepS(lf.sp, dt)) m = true; draw(lf); }
    return m;
  });
  bag.add(B.unregister);

  const o = P(0, 0, 0), ex = P(1, 0, 0), ez = P(0, 0, 1);
  const e1 = [ex[0] - o[0], ex[1] - o[1]], e2 = [ez[0] - o[0], ez[1] - o[1]], det = e1[0] * e2[1] - e1[1] * e2[0];
  let t = -1;
  function aim(f) {
    t = f;
    const tg = f < 0 ? [26, 7] : [A * clamp(1.25 - 1.5 * f, 0.08, 1), A * clamp(1.5 * f - 0.25, 0.08, 1)];
    leaves.forEach((lf, k) => { lf.sp.t = tg[k]; });
    const on = tg[0] >= tg[1] ? 0 : 1;
    leaves.forEach((lf, k) => lf.s.sil.classList.toggle("hi", k === on));
    read.textContent = f < 0 ? "rest" : Math.round(Math.max(tg[0], tg[1])) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const dx = sx - o[0], dy = sy - o[1], x = (dx * e2[1] - dy * e2[0]) / det, z = (e1[0] * dy - e1[1] * dx) / det;
      aim(x < -18 || x > W + 18 || z < -6 || z > H + 26 ? -1 : clamp(x / W, 0, 1));
    },
    leave: () => aim(-1),
  }));
  aim(-1);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { A = v; if (t >= 0) aim(t); }, destroy: bag.dispose };
}

hairline({
  name: "mashrabiya",
  means: "A lattice window in a wall: the leaf on the pointer's side swings open toward it, the other only a little.",
  rules: [1, 3, 5, 8],
  range: [40, 75, 100],
  tour: [[175, 190], [251, 190], [275, 150], null],
  mount,
});

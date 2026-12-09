/**
 * Torsion balance: a Cavendish apparatus on a round base. A fine wire hangs
 * from a gallows arm; on it a light beam carries a small sphere at each end,
 * and two heavy spheres stand on posts beside them. The pointer, along the
 * base, sets the pull: the beam twists on its wire towards it, on a spring.
 * At rest the beam sits a little twisted, its spheres bright. The slider is
 * how quickly the beam follows (a stiffer or softer spring).
 *
 * The pattern: a continuous angle (spotlights' spring); the hit is on the
 * base's plane, which never moves; parts re-sort by depth as the beam turns.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, prism, proj, rad, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RB = 54, BZ = 6, HZ = 44, ARM = 34, BR = 4.5, BIG = 11, BIGA = 70, TOP = 96, REST = 14, SPAN = 36;
const disc = (x, y, r, n = 48) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-RB, -RB, 0], [RB, RB, 0], [RB, -RB, 0], [-RB, RB, 0], [0, -RB + 6, TOP + 4], [0, 0, TOP + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, disc(0, 0, RB, 64), disc(0, 0, RB - 2, 64), 0, BZ));
  // the gallows: a post at the back and an arm out over the middle
  const [pr, pi] = rings(-3, -RB + 3, 3, -RB + 9, 2, 0.8);
  put(solid(g), prism(P, front, pr, pi, BZ, TOP + 4));
  const [ar, ai] = rings(-2, -RB + 4, 2, 2, 1.5, 0.6);
  put(solid(g), prism(P, front, ar, ai, TOP, TOP + 4));
  const sphere = (x, y, z, r) => poly(circ(r * C.S, 32).map((q) => { const c = P(x, y, z); return [c[0] + q.u, c[1] + q.v]; }));

  // the heavy spheres on posts, the small spheres, and the wire with its beam
  const bigs = [1, -1].map((s) => {
    const x = s * ARM * Math.cos(rad(BIGA)), y = s * ARM * Math.sin(rad(BIGA)), grp = mk("g", {}, g);
    const [qr, qi] = rings(x - 2, y - 2, x + 2, y + 2, 1.5, 0.6);
    put(solid(grp), prism(P, front, qr, qi, BZ, HZ - BIG));
    mk("path", { class: "sil", d: sphere(x, y, HZ, BIG) }, grp);
    return { grp, d: x + y };
  });
  const mid = mk("g", {}, g);
  mk("path", { class: "nf lo", d: seg(P(0, 0, TOP), P(0, 0, HZ)) }, mid);
  const beam = mk("path", { class: "nf hi" }, mid);
  const smalls = [0, 1].map(() => { const grp = mk("g", {}, g); return { grp, el: mk("path", { class: "sil hi" }, grp), d: 0 }; });

  const tw = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const a = Math.round(tw.x * 20) / 20;
    if (a === last) return;
    last = a;
    const c = Math.cos(rad(a)), s = Math.sin(rad(a));
    const ends = [1, -1].map((k) => [k * ARM * c, k * ARM * s]);
    beam.setAttribute("d", seg(P(ends[0][0] * 0.86, ends[0][1] * 0.86, HZ), P(ends[1][0] * 0.86, ends[1][1] * 0.86, HZ)));
    ends.forEach(([x, y], k) => { smalls[k].el.setAttribute("d", sphere(x, y, HZ, BR)); smalls[k].d = x + y; });
    const order = [...bigs, ...smalls, { grp: mid, d: 0 }].sort((p, q) => p.d - q.d);
    for (const o of order) g.appendChild(o.grp);
  }
  const B = register(stage, (dt) => { const m = stepS(tw, dt); draw(); return m; });
  bag.add(B.unregister);

  const sx0 = P(-RB, RB, 0)[0], sx1 = P(RB, -RB, 0)[0];
  function set(t) {
    tw.t = t === null ? REST : lerp(-SPAN, SPAN, t);
    read.textContent = t === null ? "rest" : `${Math.round(tw.t)}°`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], BZ);
      set(Math.hypot(x, y) > RB + 20 ? null : clamp((p[0] - sx0) / (sx1 - sx0), 0, 1));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { tw.k = 100 * v; tw.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "torsionbalance",
  means: "A torsion balance: a small-sphere beam hangs on a fine wire between heavy spheres and twists towards the pointer.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.6],
  tour: [[130, 225], [283, 220], [210, 240], null],
  mount,
});

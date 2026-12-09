/**
 * Gamma camera: a ring gantry with two flat detector heads held opposite each
 * other round the bore, over a patient table running out of it. The pointer
 * names an angle round the bore: both heads orbit on a spring until the bright
 * one faces it. At rest the bright head sits up and to the left. The slider is
 * how quickly the heads follow.
 *
 * The pattern: a continuous aim (spotlights) on an angle; the hit is on the
 * plane through the heads, which never moves.
 */
const {
  Cam, clamp, fillet, fit, facing, hull, open, poly, prism, proj, rad, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const AZ = 58, RB = 26, R = 34, D = 11, WT = 15, HX0 = 23, HX1 = 60, TZ = 40, REST = 165;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.5);
  const E = R + D + WT;
  fit(C, [[0, -54, 0], [20, 54, 0], [0, -54, 112], [20, 54, 112], [124, 12, 0], [124, -12, 0], [HX1, E, AZ], [HX1, -E, AZ], [HX1, 0, AZ - E]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the gantry and its bore
  const [gr, gi] = rings(0, -54, 20, 54, 9, 2);
  put(solid(g), prism(P, front, gr, gi, 0, 112));
  const circle = (x, r) => Array.from({ length: 48 }, (_, i) => { const t = (i / 48) * Math.PI * 2; return P(x, r * Math.cos(t), AZ + r * Math.sin(t)); });
  mk("path", { d: poly(circle(20, RB)) }, g);
  mk("path", { class: "lo nf", d: poly(circle(20, RB - 4)) }, g);
  const back = mk("g", {}, g), mid = mk("g", {}, g), fore = mk("g", {}, g);
  // the table: a pedestal, a long top, a patient lying on it
  const [pr, pi] = rings(90, -8, 108, 8, 3, 1.5);
  put(solid(mid), prism(P, front, pr, pi, 0, TZ));
  const [tr, ti] = rings(20, -12, 124, 12, 4, 1.5);
  put(solid(mid), prism(P, front, tr, ti, TZ, TZ + 4));
  const body = [];
  for (const x of [26, 96]) for (let i = 0; i <= 12; i++) { const t = (i / 12) * Math.PI; body.push(P(x, 9 * Math.cos(t), TZ + 4 + 7 * Math.sin(t))); }
  for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2; body.push(P(103 + 6 * Math.cos(t), 6 * Math.sin(t), TZ + 10)); body.push(P(103 + 6 * Math.cos(t), 6 * Math.sin(t), TZ + 4)); }
  const bh = hull(body);
  mk("path", { d: poly(fillet(bh, bh.map(() => 2))) }, mid);

  const heads = [0, 1].map((k) => {
    const grp = mk("g", {}, fore);
    return { k, grp, arm: mk("path", { class: "nf" }, grp), sil: mk("path", { class: k === 0 ? "sil hi" : "sil" }, grp), face: mk("path", { class: "lo nf" }, grp) };
  });
  const th = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    if (th.x === last) return;
    last = th.x;
    const order = [];
    for (const h of heads) {
      const a = rad(th.x + h.k * 180), c = Math.cos(a), s = Math.sin(a);
      const at = (x, u, w) => P(x, u * c - w * s, AZ + u * s + w * c);
      const pts = [];
      for (const x of [HX0, HX1]) for (const u of [R, R + D]) for (const w of [-WT, WT]) pts.push(at(x, u, w));
      const hp = hull(pts);
      h.sil.setAttribute("d", poly(fillet(hp, hp.map(() => 2))));
      h.face.setAttribute("d", open([at(HX0 + 2, R + 0.6, -WT + 2), at(HX1 - 2, R + 0.6, -WT + 2), at(HX1 - 2, R + 0.6, WT - 2), at(HX0 + 2, R + 0.6, WT - 2), at(HX0 + 2, R + 0.6, -WT + 2)]));
      h.arm.setAttribute("d", seg(at(20, R + D + 3, 0), at(HX0 + 1, R + D + 3, 0)) + seg(at(20, R + D + 3, 4), at(HX0 + 1, R + D + 3, 4)));
      order.push([0.61 * (R + D / 2) * c + 0.5 * (AZ + (R + D / 2) * s - TZ), h]);
    }
    order.sort((p, q) => p[0] - q[0]);
    for (const [d, h] of order) (d > 0 ? fore : back).appendChild(h.grp);
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  // the plane x = 48, through the heads: screen offsets to (y, z) round the axis
  const O = P(48, 0, AZ), Ey = P(48, 1, AZ), Ez = P(48, 0, AZ + 1);
  const ey = [Ey[0] - O[0], Ey[1] - O[1]], ez = [Ez[0] - O[0], Ez[1] - O[1]], det = ey[0] * ez[1] - ey[1] * ez[0];
  function aim(p) {
    const dx = p[0] - O[0], dy = p[1] - O[1];
    const y = (dx * ez[1] - dy * ez[0]) / det, z = (ey[0] * dy - ey[1] * dx) / det;
    if (Math.hypot(y, z) > 95) return retarget(null);
    retarget(Math.atan2(z, y) * 180 / Math.PI);
  }
  function retarget(a) {
    th.t += (((((a ?? REST) - th.t) % 360) + 540) % 360) - 180;
    read.textContent = a === null ? "rest" : Math.round((a + 360) % 360) + "°";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { th.k = 100 * v; th.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "gammacamera",
  means: "A gamma camera over a patient table: its two detector heads orbit the bore until the bright one faces the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[142, 156], [255, 138], [197, 239], null],
  mount,
});

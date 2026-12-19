/**
 * Meridian circle: a transit telescope on an east–west axle between two
 * stone piers on a slab, a graduated setting circle on the axle and a drum
 * at the tube's middle. The pointer is the star: the telescope swings on its
 * axle, in the meridian, to aim toward it on a spring, and the read-out gives
 * its altitude. At rest it points up at a slant, the tube bright. The slider
 * is how quickly it follows.
 *
 * The pattern: a continuous aim (spotlights' rotated cylinder hull); the hit
 * is the pointer's direction from the axle's fixed screen point.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rad, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const AZ = 50, A0 = 16, A1 = 164, REST = 58, FR = 46, BK = 22;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
function tubeRings(P, c, d, spec) {
  const u = nrm(cross(d, Math.abs(d[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1])), v = cross(u, d);
  return spec.map(([o, r]) => Array.from({ length: 28 }, (_, i) => {
    const t = (i / 28) * Math.PI * 2;
    return P(...[0, 1, 2].map((j) => c[j] + d[j] * o + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])));
  }));
}
const tubePath = (P, c, d, spec) => poly(hull(tubeRings(P, c, d, spec).flat()));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-30, -40, 0], [30, 40, 0], [30, -40, 0], [-30, 40, 0], [FR, 0, AZ + FR], [-FR, 0, AZ + FR], [0, 0, AZ + FR + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [so, si] = rings(-30, -40, 30, 40, 7, 1.8);
  put(solid(g), prism(P, front, so, si, 0, 5));
  const pier = (y0, y1) => { const [o, i] = rings(-9, y0, 9, y1, 3, 1); put(solid(g), prism(P, front, o, i, 5, AZ - 3)); };
  pier(-36, -22);
  const c = [0, 0, AZ];
  mk("path", { class: "sil", d: tubePath(P, c, [0, 1, 0], [[-38, 2.6], [0, 2.6]]) }, g);
  // the setting circle, a graduated disc on the axle
  const disc = (r) => Array.from({ length: 48 }, (_, i) => { const t = (i / 48) * Math.PI * 2; return P(r * Math.cos(t), -14, AZ + r * Math.sin(t)); });
  const ticks = [];
  for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2, r0 = i % 6 ? 15 : 13; ticks.push(seg(P(r0 * Math.cos(t), -14, AZ + r0 * Math.sin(t)), P(17 * Math.cos(t), -14, AZ + 17 * Math.sin(t)))); }
  mk("path", { class: "sil", d: poly(disc(18.5)) }, g);
  mk("path", { class: "nf lo", d: ticks.join("") }, g);
  const tube = mk("path", { class: "sil hi" }, g), dew = mk("path", { class: "nf lo" }, g);
  put(solid(g), prism(P, front, rings(-7, -7, 7, 7, 3, 1)[0], rings(-7, -7, 7, 7, 3, 1)[1], AZ - 8, AZ + 8));
  mk("path", { class: "sil", d: tubePath(P, c, [0, 1, 0], [[0, 2.6], [38, 2.6]]) }, g);
  pier(22, 36);
  const ang = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  const O = P(...c), dirs = [];
  for (let a = A0; a <= A1; a++) { const q = P(Math.cos(rad(a)), 0, AZ + Math.sin(rad(a))), n = Math.hypot(q[0] - O[0], q[1] - O[1]); dirs.push([a, (q[0] - O[0]) / n, (q[1] - O[1]) / n]); }

  function draw() {
    if (Math.abs(ang.x - last) < 1e-3) return;
    last = ang.x;
    const d = [Math.cos(rad(ang.x)), 0, Math.sin(rad(ang.x))];
    tube.setAttribute("d", tubePath(P, c, d, [[-BK - 4, 2.5], [-BK, 4.5], [FR - 8, 6], [FR, 6.8]]));
    dew.setAttribute("d", poly(tubeRings(P, c, d, [[FR, 5.2]])[0]));
  }
  const L = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(L.unregister);

  function set(a) {
    ang.t = a === null ? REST : a;
    read.textContent = a === null ? "rest" : Math.round(a <= 90 ? a : 180 - a) + "°";
    L.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const vx = p[0] - O[0], vy = p[1] - O[1], n = Math.hypot(vx, vy);
      if (n > 170) return set(null);
      if (n < 8) return;
      let best = dirs[0], bd = -2;
      for (const q of dirs) { const dd = (q[1] * vx + q[2] * vy) / n; if (dd > bd) { bd = dd; best = q; } }
      set(clamp(best[0], A0, A1));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return {
    set: (v) => { ang.k = 100 * v; ang.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "meridiancircle",
  means: "A meridian circle: the telescope swings on its axle between two piers to aim toward the pointer; the read-out gives altitude.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[255, 123], [137, 45], [200, 40], null],
  mount,
});

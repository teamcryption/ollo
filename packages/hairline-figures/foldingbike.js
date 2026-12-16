/**
 * Folding bike: a small-wheeled bike with a fat main tube split by a hinge.
 * The pointer is where the front half should go: it swings round the hinge's
 * upright axis to point at it, wheel, fork and bars together, and the read-out
 * gives the fold angle. At rest the front half stands a little ajar and the
 * hinge clamp is the bright mark. The slider is how quickly it follows.
 *
 * The pattern: a continuous aim (a spring on one angle); the hit is on the
 * floor's plane, which never moves.
 */
const {
  Cam, clamp, fillet, fit, hull, poly, proj, rad, seg, unproj, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const HX = 2, HZ = 19, RW = 13, REST = 16, MAXF = 165;
const RND = (pts, r) => fillet(pts, pts.map(() => r), 3);
const box = (x0, z0, x1, z1, r) => RND([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], r);
const ring = (cx, cz, R, n = 32) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [cx + R * Math.cos(t), cz + R * Math.sin(t)]; });
const inset = (pr, b) => {
  const xs = pr.map((p) => p[0]), zs = pr.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const fx = Math.max(0, 1 - (2 * b) / (x1 - x0)), fz = Math.max(0, 1 - (2 * b) / (z1 - z0));
  return pr.map(([x, z]) => [cx + (x - cx) * fx, cz + (z - cz) * fz]);
};
// a convex side profile [[x, z]], extruded across y from y0 to y1 (y1 the near face)
const slab = (T, pr, y0, y1, b = 1.2) => ({
  sil: poly(hull(pr.map(([x, z]) => T(x, y0, z)).concat(pr.map(([x, z]) => T(x, y1, z))))),
  crease: poly(inset(pr, b).map(([x, z]) => T(x, y1, z))),
});
const spokes = (T, cx, cz, y) => [0, 1, 2, 3, 4].map((k) => {
  const a = (k / 5) * Math.PI * 2 + 0.3, c = Math.cos(a), s = Math.sin(a);
  return seg(T(cx + 1.6 * c, y, cz + 1.6 * s), T(cx + 10 * c, y, cz + 10 * s));
}).join("");

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.1);
  const ext = [[-48, 0, 0], [-48, 0, 26], [-24, 0, 44], [-12, 4, 0]];
  for (const f of [0, 45, 90, 135, MAXF]) {
    const c = Math.cos(rad(f)), s = Math.sin(rad(f));
    for (const [x, z] of [[47, 13], [34, 0], [21, 13], [23, 48]]) for (const y of [-9, 9]) ext.push([HX + (x - HX) * c - y * s, (x - HX) * s + y * c, z]);
  }
  fit(C, ext, 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);

  // the rear half, fixed: wheel, stays, seat tube, main tube stub, chainring, saddle
  put(solid(g), slab(P, ring(-34, 13, RW), -2, 2, 2.6));
  mk("path", { class: "nf lo", d: spokes(P, -34, 13, 2) }, g);
  mk("path", { class: "nf sil", d: seg(P(-34, 0, 13), P(-12, 0, 11)) + seg(P(-34, 0, 13), P(-14, 0, 28)) + seg(P(-12, 0, 11), P(-17, 0, 41)) }, g);
  put(solid(g), slab(P, box(-15, 15, HX, 23, 3), -2.2, 2.2));
  put(solid(g), slab(P, ring(-12, 11, 6, 24), 2.4, 3.4, 1.4));
  mk("path", { class: "nf sil", d: seg(P(-12, 3.6, 11), P(-8, 4.4, 4.5)) + seg(P(-10.5, 4.4, 4.5), P(-5.5, 4.4, 4.5)) }, g);
  put(solid(g), slab(P, box(-25, 41, -10, 45, 2), -3.2, 3.2));

  // the front half, turned about the hinge's upright axis
  const fg = mk("g", {}, g);
  const fw = solid(fg), fsp = mk("path", { class: "nf lo" }, fg), ft = solid(fg);
  const fk = mk("path", { class: "nf sil" }, fg), fb = solid(fg);
  const dot = mk("circle", { r: 2.4, class: "dot" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;

  function draw() {
    const f = sp.x;
    if (Math.abs(f - drawn) < 1e-3) return;
    drawn = f;
    const c = Math.cos(rad(f)), s = Math.sin(rad(f));
    const T = (x, y, z) => P(HX + (x - HX) * c - y * s, (x - HX) * s + y * c, z);
    const n = c - s >= 0 ? 1 : -1;
    put(fw, slab(T, ring(34, 13, RW), -2 * n, 2 * n, 2.6));
    fsp.setAttribute("d", spokes(T, 34, 13, 2 * n));
    put(ft, slab(T, box(HX, 15, 27, 23, 3), -2.2 * n, 2.2 * n));
    fk.setAttribute("d", seg(T(28, -3, 22), T(34, -3, 13)) + seg(T(28, 3, 22), T(34, 3, 13)) + seg(T(25, 0, 23), T(23, 0, 46)));
    put(fb, slab(T, box(20, 45, 26, 48, 1.4), -9 * n, 9 * n));
    place(dot, T(HX, 2.4, HZ));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    let t = REST;
    if (over) {
      let a = (Math.atan2(over[1], over[0] - HX) * 180) / Math.PI;
      if (a < -90) a += 360;
      t = clamp(a, 0, MAXF);
    }
    sp.t = t;
    fw.sil.classList.toggle("hi", !!over);
    ft.sil.classList.toggle("hi", !!over);
    dot.setAttribute("class", over ? "dot m" : "dot");
    read.textContent = over ? Math.round(t) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.hypot(x - HX, y) > 90 || Math.hypot(x - HX, y) < 6 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "foldingbike",
  means: "A folding bike: the front half swings round the frame hinge to point at the pointer, and the read-out gives the fold angle.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[281, 240], [230, 272], [162, 261], null],
  mount,
});

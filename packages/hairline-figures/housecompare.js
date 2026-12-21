/**
 * Compare homes: two different houses, a gabled cottage with a chimney and a
 * flat-roofed villa in two storeys, on the two ends of one beam over a round
 * roller. The beam tips down toward the side the pointer is on, the farther
 * out the more, and the house on the low side is bright. At rest the cottage
 * weighs a little more. The slider is how far the beam may tip.
 *
 * The pattern: a continuous lean (terrain's spring, on one angle); the hit is
 * the pointer's screen x, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 82, W = 24, RR = 17, G = 5, ZP = G + RR * 2, REST = -7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-H, W, G + 10], [H, -W, G + 10], [-60, 0, ZP + 62], [60, 0, ZP + 58], [H, W, G]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const round = (pts, r) => { const h = hull(pts); return poly(fillet(h, h.map(() => r), 3)); };
  const T = { a: 0 };
  // a point on the beam: u along it, v across, w up from its underside; it turns about the roller's top
  const at = (u, v, w) => { const c = Math.cos(T.a), s = Math.sin(T.a); return P(u * c + w * s, v, ZP - u * s + w * c); };

  const [br, bi] = rings(-50, -32, 50, 32, 12, 2);
  put(solid(g), prism(P, front, br, bi, 0, G));
  // the roller, in two cradling chocks
  const wheel = (y, r) => Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2; return P(r * Math.cos(a), y, G + RR + r * Math.sin(a)); });
  const chock = (s) => { const p = []; for (const y of [-20, 20]) p.push(P(s * 10, y, G), P(s * 27, y, G), P(s * 25, y, G + 5), P(s * 15, y, G + 9)); mk("path", { class: "", d: round(p, 1.2) }, g); };
  chock(-1);
  mk("path", { class: "sil", d: poly(hull([...wheel(-W + 3, RR), ...wheel(W - 3, RR)])) }, g);
  mk("path", { class: "nf lo", d: poly(wheel(W - 3, RR - 1.8)) }, g);
  mk("path", { class: "nf", d: poly(wheel(W - 3, 5)) }, g);
  chock(1);

  const parts = [];
  const part = (cls, d, who = -1) => { const el = mk("path", { class: cls }, g); parts.push({ el, d, who }); return el; };
  const cube = (u0, u1, v0, v1, w0, w1) => { const p = []; for (const u of [u0, u1]) for (const v of [v0, v1]) for (const w of [w0, w1]) p.push(at(u, v, w)); return p; };
  const block = (u0, u1, v0, v1, w0, w1, who, r = 1.4, b = 1.2, cls = "sil") => {
    part(cls, () => round(cube(u0, u1, v0, v1, w0, w1), r), who);
    part("nf lo", () => open(fillet([at(u0 + b, v1 - b, w1), at(u1 - b, v1 - b, w1), at(u1 - b, v0 + b, w1)], [0, r, 0], 3)));
  };
  const onV = (v, u0, u1, w0, w1) => poly([at(u0, v, w0), at(u1, v, w0), at(u1, v, w1), at(u0, v, w1)]);
  const onU = (u, v0, v1, w0, w1) => poly([at(u, v0, w0), at(u, v1, w0), at(u, v1, w1), at(u, v0, w1)]);

  // the beam
  const F = 5;
  block(-H, H, -W, W, 0, F, -1, 4, 2);

  // the cottage: gable to the viewer, steep roof, chimney, porch
  const A = { u0: -74, u1: -36, v0: -17, v1: 15, e: F + 22, r: F + 47 }, am = (A.u0 + A.u1) / 2;
  part("sil", () => round([...cube(A.u0, A.u1, A.v0, A.v1, F, A.e), at(am, A.v0, A.r), at(am, A.v1, A.r)], 1.2), 0);
  part("nf", () => onV(A.v1, am - 14, am - 5, F, F + 16) + onV(A.v1, am + 3, am + 14, F + 6, F + 16) + onV(A.v1, am - 4.5, am + 4.5, A.e + 2, A.e + 11) + onU(A.u1, -12, -3, F + 6, F + 16) + onU(A.u1, 2, 11, F + 6, F + 16));
  part("nf lo", () => seg(at(am + 8.5, A.v1, F + 6), at(am + 8.5, A.v1, F + 16)) + seg(at(am, A.v1, A.e + 2), at(am, A.v1, A.e + 11)) + seg(at(A.u1, -7.5, F + 6), at(A.u1, -7.5, F + 16)) + seg(at(A.u1, 6.5, F + 6), at(A.u1, 6.5, F + 16)));
  const ov = 3, k = (A.r - A.e) / (am - A.u0), eu = A.u1 + ov, ew = A.e - ov * k;
  part("sil", () => { const q = [at(am, A.v0 - ov, A.r + 2.4), at(am, A.v1 + ov, A.r + 2.4), at(eu, A.v1 + ov, ew + 2.4), at(eu, A.v0 - ov, ew + 2.4)]; return poly(fillet(q, [1, 1, 1, 1], 3)); }, 0);
  part("nf lo", () => [0.3, 0.55, 0.8].map((t) => seg(at(am + (eu - am) * t, A.v0 - ov, A.r + 2.4 + (ew - A.r) * t), at(am + (eu - am) * t, A.v1 + ov, A.r + 2.4 + (ew - A.r) * t))).join(""));
  part("sil", () => poly([at(A.u0 - ov, A.v1 + ov, ew + 2.4), at(am, A.v1 + ov, A.r + 2.4), at(eu, A.v1 + ov, ew + 2.4), at(eu, A.v1 + ov, ew - 0.6), at(am, A.v1 + ov, A.r - 1.4), at(A.u0 - ov, A.v1 + ov, ew - 0.6)]), 0);
  part("", () => round(cube(am + 5, am + 11, -10, -3, A.r - 11, A.r + 9), 1));
  part("nf", () => round(cube(am + 4, am + 12, -11, -2, A.r + 8, A.r + 10.5), 0.8));

  // the villa: a long ground floor, an upper box cantilevered over it, flat roofs and wide glass
  const g0 = F, g1 = F + 19, t1 = F + 41;
  block(30, 74, -18, 12, g0, g1, 1);
  part("nf", () => onV(12, 34, 52, g0 + 1.5, g1 - 3) + onV(12, 58, 66, g0, g1 - 4) + onU(74, -13, 7, g0 + 4, g1 - 4));
  part("nf lo", () => seg(at(43, 12, g0 + 1.5), at(43, 12, g1 - 3)) + seg(at(74, -3, g0 + 4), at(74, -3, g1 - 4)));
  block(26, 58, -20, 17, g1, t1, 1);
  part("nf", () => onV(17, 30, 54, g1 + 4, t1 - 5) + onU(58, -14, 11, g1 + 4, t1 - 5));
  part("nf lo", () => [38, 46].map((u) => seg(at(u, 17, g1 + 4), at(u, 17, t1 - 5))).join("") + [-5.5, 3].map((v) => seg(at(58, v, g1 + 4), at(58, v, t1 - 5))).join(""));
  block(24, 60, -22, 19, t1, t1 + 3, 1, 1.2, 2);
  // the terrace's rail on the lower roof
  part("nf", () => open([at(59, 11, g1 + 6.5), at(73, 11, g1 + 6.5), at(73, -17, g1 + 6.5), at(60, -17, g1 + 6.5)]) + [[66, 11], [73, 11], [73, 2], [73, -8], [73, -17]].map(([u, v]) => seg(at(u, v, g1), at(u, v, g1 + 6.5))).join(""));

  const sp = spring(REST);
  let last = NaN;
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    if (!(Math.abs(sp.x - last) <= 0.01)) { last = sp.x; T.a = (sp.x * Math.PI) / 180; for (const q of parts) q.el.setAttribute("d", q.d()); }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = over === null ? REST : over * max;
    const low = sp.t < 0 ? 0 : 1;
    for (const q of parts) if (q.who >= 0) { q.el.classList.toggle("hi", q.who === low); q.el.classList.toggle("sil", q.who !== low); }
    read.textContent = over === null ? "rest" : Math.abs(Math.round(sp.t)) + "°";
    B.wake();
  }
  const mid = P(0, 0, ZP)[0];
  bag.add(pointer(stage, {
    move: (p) => { over = clamp((p[0] - mid) / 85, -1, 1); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { max = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "housecompare",
  means: "Two different houses on one beam: it tips down toward the side the pointer is on, and the house on the low side is bright.",
  rules: [1, 3, 5, 8],
  range: [8, 15, 19],
  tour: [[290, 180], [110, 130], [230, 160], null],
  mount,
});

/**
 * House insulation: a small gabled house between the two halves of a thick
 * quilted jacket cut to its own shape, with a zip up the front. The nearer
 * the pointer is to the house, the further the halves close; once they meet,
 * the zip's slider runs up the seam. At rest the jacket hangs open round the
 * house, the slider bright. The slider below is how wide it opens.
 *
 * The pattern: one continuous progress (a spring) from the pointer's distance.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const w = 23, y0 = -22, y1 = 22, h = 27, K = 0.62, T = 7, W = w + T, YY = y1 + T, HH = h + T * 0.55, REST = 0.15;
const top = h + w * K, TT = HH + W * K;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gape = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-W - 26, 0, TT], [-W - 26, -YY, HH], [-W - 26, YY, 0], [W + 26, YY, -3], [W + 26, -YY, 0], [0, -YY, TT]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, a0, b0, a1, b1, z0, z1, r = 1.2, b = 0.8) => { const s = solid(par), [o, i] = rings(a0, b0, a1, b1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const round = (pts, r) => poly(fillet(pts, pts.map(() => r), 4));
  box(g, -W - 30, -YY - 5, W + 30, YY + 7, -4, 0, 6, 1.6);

  // the far half's inside, the house, the far half's roof and front, the near half
  const inG = mk("g", {}, g), hg = mk("g", {}, g), farG = mk("g", {}, g), nearG = mk("g", {}, g), zip = mk("g", {}, g);
  const add = (par, cls) => mk("path", { class: cls }, par);
  const inS = add(inG, "sil"), inL = add(inG, "nf"), roofS = add(farG, "sil"), roofL = add(farG, "nf lo"), panS = add(farG, "sil"), panL = add(farG, "nf lo"), panT = add(farG, "nf");
  const nearS = add(nearG, "sil"), nearF = add(nearG, "nf"), nearL = add(nearG, "nf lo"), nearT = add(nearG, "nf"), pull = add(zip, "sil hi"), tab = add(zip, "sil hi");

  const end = (y) => [P(-w, y, 0), P(w, y, 0), P(w, y, h), P(0, y, top), P(-w, y, h)];
  mk("path", { class: "sil", d: poly(hull(end(y0).concat(end(y1)))) }, hg);
  const eave = w + 3, slab = (s) => poly(hull([y0 - 2, y1 + 2].flatMap((y) => [P(0, y, top), P(s * eave, y, top - eave * K), P(s * eave, y, top - eave * K + 2), P(0, y, top + 2)])));
  mk("path", { class: "sil", d: slab(-1) }, hg);
  mk("path", { class: "sil", d: slab(1) }, hg);
  const qf = (a, b, s, t) => poly([P(a, y1, s), P(b, y1, s), P(b, y1, t), P(a, y1, t)]);
  mk("path", { class: "nf", d: qf(-6, 6, 0, 19) }, hg);
  mk("path", { class: "nf lo", d: qf(-3.5, 3.5, 9, 16) + qf(-18, -10, 8, 18) + qf(10, 18, 8, 18) + poly(circ(4, 24).map((q) => P(q.u, y1, 29 + q.v))) + seg(P(-4, y1, 29), P(4, y1, 29)) + seg(P(0, y1, 25), P(0, y1, 33)) }, hg);

  // the quilting: a lattice of diamonds over a panel given by its corners
  const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const quilt = (a, b, c, d, nu, nv) => {
    const at = (i, j) => mix(mix(a, b, i / nu), mix(d, c, i / nu), j / nv);
    let q = "";
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) q += (i + j) % 2 ? seg(at(i, j), at(i + 1, j + 1)) : seg(at(i + 1, j), at(i, j + 1));
    return q;
  };
  // the same lattice on a front panel, each stitch cut at the zip, the foot, the corner and the gable
  const front2 = (F, s) => {
    let q = "";
    for (const m of [1.1, -1.1]) for (let c = -36; c < 84; c += 11) {
      let a = 3, b = W;
      if (m > 0) { a = Math.max(a, -c / m); b = Math.min(b, (TT - c) / (m + K)); } else { b = Math.min(b, -c / m); a = Math.max(a, (TT - c) / (m + K)); }
      if (b > a) q += seg(F(s * a, YY, c + m * a), F(s * b, YY, c + m * b));
    }
    return q;
  };
  let last = "";
  function draw(v) {
    const k = v + "," + gape;
    if (k === last) return;
    last = k;
    const d = gape * (1 - clamp(v / 0.75, 0, 1)), up = clamp((v - 0.75) / 0.25, 0, 1);
    const L = (x, y, z) => P(x - d, y, z), R = (x, y, z) => P(x + d, y, z);
    const pan = (F, s, y) => [F(0, y, 0), F(s * W, y, 0), F(s * W, y, HH), F(0, y, TT)];
    // the far half
    inS.setAttribute("d", poly(hull(pan(L, -1, -YY).concat(pan(L, -1, YY)))));
    inL.setAttribute("d", poly([L(0, y0 - 1, 0), L(0, y1 + 1, 0), L(0, y1 + 1, top + 3), L(0, y0 - 1, top + 3)]));
    roofS.setAttribute("d", round(hull([-YY, YY].flatMap((y) => [L(0, y, TT), L(-W, y, HH), L(-W, y, HH - T), L(0, y, TT - T)])), 2));
    roofL.setAttribute("d", [0.33, 0.66].map((t) => seg(L(-W * t, -YY, TT - W * K * t), L(-W * t, YY, TT - W * K * t))).join(""));
    panS.setAttribute("d", round(hull(pan(L, -1, YY).concat(pan(L, -1, y1 + 1))), 1.5));
    panL.setAttribute("d", front2(L, -1) + poly(pan(L, -1, YY)));
    // the near half
    nearS.setAttribute("d", round(hull(pan(R, 1, YY).concat(pan(R, 1, -YY))), 3));
    nearF.setAttribute("d", seg(R(W, YY, HH), R(0, YY, TT)) + seg(R(W, YY, HH), R(W, -YY, HH)));
    nearL.setAttribute("d", front2(R, 1) + seg(R(W, YY, 1), R(W, YY, HH))
      + quilt(R(W, YY, 0), R(W, -YY, 0), R(W, -YY, HH), R(W, YY, HH), 8, 4) + quilt(R(W, YY, HH), R(W, -YY, HH), R(0, -YY, TT), R(0, YY, TT), 8, 4));
    // the zip's teeth on both edges, and its slider
    const teeth = (F, s) => { let q = ""; for (let z = 2; z < TT - 2; z += 2.6) q += seg(F(0, YY, z), F(s * 2, YY, z)); return q; };
    panT.setAttribute("d", teeth(L, -1)); nearT.setAttribute("d", teeth(R, 1));
    const z = 5 + up * (TT - 16), sl = (a, b, s, t) => round([L(a, YY + 1, s), L(b, YY + 1, s), L(b, YY + 1, t), L(a, YY + 1, t)], 1.2);
    pull.setAttribute("d", sl(-3.4, 3.4, z, z + 7)); tab.setAttribute("d", sl(-1.7, 1.7, z - 5, z + 3));
  }
  const sp = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(clamp(sp.x, 0, 1)); return m; });
  bag.add(B.unregister);

  const mid = P(0, YY, 22);
  function aim(p) {
    const q = p ? Math.hypot(p[0] - mid[0], p[1] - mid[1]) : 999, on = q < 190;
    sp.t = on ? clamp(1.12 - q / 130, 0, 1) : REST;
    read.textContent = on ? Math.round(sp.t * 100) + "%" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { gape = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "insulationhouse",
  means: "A house in a quilted insulation jacket: the nearer the pointer, the further its halves close, then the zip runs up.",
  rules: [1, 3, 5, 8],
  range: [20, 25, 28],
  tour: [[60, 120], [110, 150], [160, 185], null],
  mount,
});

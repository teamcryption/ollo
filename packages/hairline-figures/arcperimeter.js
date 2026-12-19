/**
 * Arc perimeter: the eye doctor's field-of-vision instrument, a half-ring arc
 * pivoted at its middle on a column, the fixation light at its centre, and a
 * chin rest standing where the eye sits. The pointer is the meridian to test:
 * the arc swings round its axle to lie along it, on a spring. At rest the arc
 * leans at a slant and the fixation light is bright. The slider is how
 * quickly the arc follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (terrain's spring, on an angle); the hit is
 * the pointer's direction from the eye's fixed screen point.
 */
const {
  Cam, circ, facing, fit, poly, prism, proj, rings, seg, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const H = 62, R = 50, BW = 4, LIM = 70, REST = 48, N = 30, V = [0.61, 0.61, 0.5];
const rd = (d) => (d * Math.PI) / 180;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const depth = (q) => q[0] * V[0] + q[1] * V[1] + q[2] * V[2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  const sl = R * Math.sin(rd(LIM)), cl = R * Math.cos(rd(LIM));
  fit(C, [[-R - 12, -15, 0], [10, 15, 0], [0, R, H], [0, -R, H], [0, cl, H + sl], [0, -cl, H + sl], [0, cl, H - sl], [-R, 0, H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the base, the arc's column and its axle block, far side
  const [br, bi] = rings(-R - 13, -15, 10, 15, 6, 1.4);
  put(solid(g), prism(P, front, br, bi, 0, 5));
  put(solid(g), prism(P, front, disc(-R - 7, 0, 3.2), null, 5, H - 6));
  const [hr, hi] = rings(-R - 11, -6, -R - 3, 6, 2.4, 0.8);
  put(solid(g), prism(P, front, hr, hi, H - 6, H + 6));
  // the arc: a curved band, cut in slices painted far to near
  const arcG = mk("g", {}, g);
  const quads = Array.from({ length: N }, () => {
    const q = mk("g", {}, arcG);
    return { g: q, f: mk("path", { class: "fo" }, q), e: mk("path", { class: "nf sil" }, q), z: 0 };
  });
  const fix = flatDot(g, C, 1.9, "dot");
  place(fix, P(-R + 1, 0, H));
  // the chin rest, nearest
  put(solid(g), prism(P, front, disc(0, 0, 2.4), null, 5, H - 14));
  const [cr, ci] = rings(-5, -7, 5, 7, 3.5, 1.2);
  put(solid(g), prism(P, front, cr, ci, H - 14, H - 11));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const t = sp.x;
    if (Math.abs(t - drawn) < 1e-3) return;
    drawn = t;
    const c = Math.cos(rd(t)), s = Math.sin(rd(t));
    const pt = (f, k) => { const cf = Math.cos(f), sf = Math.sin(f); return [-R * sf, R * cf * c + s * k, H + R * cf * s - c * k]; };
    for (let i = 0; i < N; i++) {
      const q = quads[i], f0 = (Math.PI * i) / N, f1 = (Math.PI * (i + 1)) / N;
      const S = [pt(f0, BW), pt(f1, BW), pt(f1, -BW), pt(f0, -BW)].map((p) => P(p[0], p[1], p[2]));
      q.f.setAttribute("d", poly(S));
      let e = seg(S[0], S[1]) + seg(S[3], S[2]);
      if (i === 0) e += seg(S[0], S[3]);
      if (i === N - 1) e += seg(S[1], S[2]);
      q.e.setAttribute("d", e);
      q.z = depth(pt((f0 + f1) / 2, 0));
    }
    [...quads].sort((p, q) => p.z - q.z).forEach((q) => arcG.appendChild(q.g));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const Es = P(0, 0, H);
  function aim(p) {
    const dx = p[0] - Es[0], dy = p[1] - Es[1], L = Math.hypot(dx, dy);
    if (L < 14 || L > 170) return null;
    let best = 0, bv = -1;
    for (let d = -LIM; d <= LIM; d++) {
      const q = P(0, R * Math.cos(rd(d)), H + R * Math.sin(rd(d))), vx = q[0] - Es[0], vy = q[1] - Es[1];
      const v = Math.abs(vx * dx + vy * dy) / Math.hypot(vx, vy) / L;
      if (v > bv) { bv = v; best = d; }
    }
    return best;
  }
  function retarget(t) {
    sp.t = t ?? REST;
    for (const q of quads) q.e.classList.toggle("hi", t != null);
    fix.setAttribute("class", t != null ? "dot m" : "dot");
    read.textContent = t != null ? Math.round((t + 180) % 180) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => retarget(aim(p)), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "arcperimeter",
  means: "An arc perimeter: the half-ring arc swings round its axle to lie along the meridian the pointer points to.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[141, 239], [122, 188], [174, 72], null],
  mount,
});

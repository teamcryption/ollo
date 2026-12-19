/**
 * Fusee: a clock movement's plate holding a spring barrel and, beside it, the
 * fusee, a grooved cone on a toothed wheel. A chain runs from the barrel to
 * the cone. The pointer, along the plate, is how far the clock is wound: the
 * cone turns, the chain climbs its spiral groove from the wide foot toward
 * the narrow top, and the turns left on the barrel shrink. At rest it is a
 * little wound, the chain bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous value (a spring on the turns); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, r2, rings, ringAt, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 2.6, FX = 14, BX = -22, ZP = 5, ZW = 8, ZTOP = 36, RF0 = 14, RF1 = 5.5, RB = 15, N = 7, REST = 2.5;
const disc = (x, r, n = 48) => circ(r, n).map((q) => ({ ...q, u: q.u + x }));
const coneR = (t) => RF0 - ((RF0 - RF1) * t) / N, coneZ = (t) => ZW + 1.5 + ((ZTOP - ZW - 3) * t) / N;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-42, -22, 0], [34, 22, 0], [34, -22, 0], [-42, 22, 0], [BX, 0, ZTOP + 6], [FX, 0, ZTOP + 6]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-42, -22, 34, 22, 9, 2);
  put(solid(g), prism(P, front, pr, pi, 0, ZP));
  // the barrel, its cap, and the chain turns still on it
  put(solid(g), prism(P, front, disc(BX, RB + 2), disc(BX, RB + 1), ZP, ZW));
  put(solid(g), prism(P, front, disc(BX, RB), disc(BX, RB - 1.2), ZW, ZTOP));
  put(solid(g), prism(P, front, disc(BX, 3, 20), disc(BX, 2, 20), ZTOP, ZTOP + 4));
  const wraps = mk("path", { class: "nf lo" }, g);
  // the fusee: a toothed wheel, then the cone
  const wheel = disc(FX, RF0 + 3.5, 60).map((q, i) => (i % 2 ? q : { ...q, u: FX + (q.u - FX) * 1.06, v: q.v * 1.06 }));
  put(solid(g), prism(P, front, wheel, disc(FX, RF0 + 2.4), ZP, ZW));
  const cone = solid(g);
  cone.sil.setAttribute("d", poly(hull(ringAt(P, disc(FX, RF0), ZW).concat(ringAt(P, disc(FX, RF1), ZTOP)))));
  cone.cr.setAttribute("d", open(ringAt(P, run(disc(FX, RF1 - 1.2), front), ZTOP)));
  put(solid(g), prism(P, front, disc(FX, 2.2, 20), disc(FX, 1.4, 20), ZTOP, ZTOP + 5));
  const groove = mk("path", { class: "nf lo" }, g), wound = mk("path", { class: "nf hi" }, g), free = mk("path", { class: "nf hi" }, g);

  function spiral(t0, t1, T, dr) {
    let d = "", pen = false;
    const steps = Math.max(2, Math.ceil((t1 - t0) * 40));
    for (let i = 0; i <= steps; i++) {
      const t = t0 + ((t1 - t0) * i) / steps, a = Math.PI / 2 + 2 * Math.PI * (t - T), q = { nu: Math.cos(a), nv: Math.sin(a) };
      const vis = front(q);
      if (vis) { const r = coneR(t) + dr, p = P(FX + r * q.nu, r * q.nv, coneZ(t)); d += (pen ? "L" : "M") + r2(p[0]) + " " + r2(p[1]); }
      pen = vis;
    }
    return d;
  }

  const T = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, lastWraps = -1, over = null;
  function draw() {
    if (T.x === last) return;
    last = T.x;
    const t = clamp(T.x, 0, N);
    groove.setAttribute("d", spiral(0, N, t, 0));
    wound.setAttribute("d", t > 0.02 ? spiral(0, t, t, 0.4) : "");
    const zt = coneZ(t);
    free.setAttribute("d", seg(P(FX, coneR(t) + 0.4, zt), P(BX, RB + 0.4, zt)));
    const left = Math.round(N - t);
    if (left !== lastWraps) {
      lastWraps = left;
      let d = "";
      for (let k = 0; k < left; k++) d += open(ringAt(P, run(disc(BX, RB + 0.3), front), coneZ(N - k - 0.5)));
      wraps.setAttribute("d", d);
    }
  }
  const B = register(stage, (dt) => { const m = stepS(T, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    T.t = over ? clamp((over[0] + 38) / 68, 0, 1) * N : REST;
    read.textContent = over ? T.t.toFixed(1) + " t" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); over = Math.abs(y) < 50 && x > -70 && x < 60 ? [x, y] : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { T.k = 100 * v; T.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "fusee",
  means: "A fusee: the chain from the spring barrel climbs the grooved cone as the pointer moves along the plate, winding the clock.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[237, 233], [130, 180], [190, 212], null],
  mount,
});

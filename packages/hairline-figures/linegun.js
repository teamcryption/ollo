/**
 * Line throwing gun: a short rescue cannon on a wooden carriage, its barrel
 * on trunnions between two cheeks, and a faking box beside it with the shot
 * line coiled down in it and led up to the muzzle. The pointer is where to
 * throw: the barrel elevates toward it on a spring, and the higher it goes
 * the more line pays out of the box. At rest it lies at a low elevation,
 * bright. The slider is how quickly the barrel follows.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit
 * reads the pointer against the trunnion's screen point, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rad, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PZ = 19, BACK = 11, FWD = 24, RB = 4.4, RM = 3.3, LO = 8, HI = 62, REST = 18, BX = [20, 36], BY = [-4, 12], BZ = 9;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 4.5);
  fit(C, [[-10, -24, 0], [36, 14, 0], [36, -24, 0], [-10, 14, 0], [0, -FWD * Math.cos(rad(HI)), PZ + FWD * Math.sin(rad(HI)) + RM], [0, 14, 0]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the carriage: a bed, then the far cheek, the barrel, the near cheek
  const [br, bi] = rings(-10, -16, 10, 14, 3, 1.2);
  put(solid(g), prism(P, front, br, bi, 0, 8));
  const cheek = (x0, x1) => { const [r, i] = rings(x0, -5, x1, 7, 2, 0.6); put(solid(g), prism(P, front, r, i, 8, PZ + 1)); };
  cheek(-7.5, -5);
  const barrel = solid(g), bore = mk("path", { class: "nf lo" }, barrel.g), knob = mk("path", {}, g);
  barrel.sil.classList.add("hi");
  cheek(5, 7.5);
  const trun = circ(2.2, 20).map((q) => P(7.5, q.u, PZ + q.v));
  mk("path", { class: "nf lo", d: poly(trun) }, g);

  // the faking box and its coils, then the line led up to the muzzle
  const [fr, fi] = rings(BX[0], BY[0], BX[1], BY[1], 2.5, 1);
  put(solid(g), prism(P, front, fr, fi, 0, BZ));
  const coils = mk("path", { class: "nf lo" }, g), lead = mk("path", { class: "nf" }, g);
  const CX = (BX[0] + BX[1]) / 2, CY = (BY[0] + BY[1]) / 2;

  const el = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function ringAlong(c, d, u, v, off, r) {
    return Array.from({ length: 28 }, (_, i) => {
      const t = (i / 28) * Math.PI * 2, q = (j) => c[j] + d[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
      return P(q(0), q(1), q(2));
    });
  }
  function draw() {
    const e = Math.round(el.x * 20) / 20;
    if (e === last) return;
    last = e;
    const a = rad(e), d = [0, -Math.cos(a), Math.sin(a)], u = [1, 0, 0], v = [0, Math.sin(a), Math.cos(a)], c = [0, 0, PZ];
    const back = ringAlong(c, d, u, v, -BACK, RB), mid = ringAlong(c, d, u, v, -BACK + 3, RB + 0.6), muz = ringAlong(c, d, u, v, FWD, RM);
    barrel.sil.setAttribute("d", poly(hull(back.concat(mid, muz))));
    barrel.cr.setAttribute("d", poly(ringAlong(c, d, u, v, FWD - 3, RM + 0.4)));
    bore.setAttribute("d", poly(ringAlong(c, d, u, v, FWD, RM - 1.4)));
    knob.setAttribute("d", poly(hull(ringAlong(c, d, u, v, -BACK - 2.4, 1.8).concat(ringAlong(c, d, u, v, -BACK - 1, 2.2)))));
    // the line pays out as the barrel rises: fewer coils left in the box
    const f = clamp((e - LO) / (HI - LO), 0, 1), n = Math.round(lerp(6, 2, f));
    let dc = "";
    for (let k = 0; k < n; k++) dc += poly(circ(5.5 - k * 0.15, 24).map((q) => P(CX + q.u, CY + q.v, BZ + 0.6 + k * 1.1)));
    coils.setAttribute("d", dc);
    const m = c.map((x, j) => x + d[j] * FWD), s = [CX + 5.5, CY, BZ + 0.6 + (n - 1) * 1.1];
    const mid2 = [(m[0] + s[0]) / 2, (m[1] + s[1]) / 2, Math.min(m[2], s[2]) - 2 + f * 6];
    lead.setAttribute("d", open([P(...s), P(...mid2), P(...m)]));
  }

  const B = register(stage, (dt) => { const mv = stepS(el, dt); draw(); return mv; });
  bag.add(B.unregister);

  // the hit: the pointer's angle above the trunnion, as seen on screen
  const T = P(0, 0, PZ);
  function hit([sx, sy]) {
    const dx = sx - T[0], dy = T[1] - sy;
    if (Math.hypot(dx, dy) > 170) return null;
    return clamp(Math.atan2(dy, Math.max(10, Math.abs(dx))) * 180 / Math.PI, LO, HI);
  }
  function set(e) {
    el.t = e ?? REST;
    read.textContent = e == null ? "rest" : Math.round(e) + "°";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return {
    set: (v) => { el.k = 100 * v; el.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "linegun",
  means: "A line throwing gun on its carriage: the barrel elevates toward the pointer and the line pays out of the faking box.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[205, 121], [190, 99], [181, 59], null],
  mount,
});

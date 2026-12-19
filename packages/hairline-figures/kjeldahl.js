/**
 * Kjeldahl: a digestion flask on its rack. A round bulb sits in the cup of a
 * heater block, its long neck leaning against a rail held by two posts at the
 * back. The pointer's place across the rack is the tilt: the flask turns on
 * its bulb, the neck swinging from one side to the other. At rest it leans at
 * the working angle and the mouth of the neck is bright. The slider is the
 * widest tilt.
 *
 * The pattern: a continuous angle on a spring; the hit is the screen x of the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HB = 30, ZH = 12, BR = 15, BZ = ZH + BR - 2, NL = 56, NR = 4.2, REST = 0.62;
const U = [Math.SQRT1_2, -Math.SQRT1_2];
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.35);
  const tip = (s) => [s * NL * Math.sin(1.05) * U[0], s * NL * Math.sin(1.05) * U[1], BZ + NL * Math.cos(1.05)];
  fit(C, [[-HB, -HB, 0], [HB, HB, 0], [HB, -HB, 0], [-HB, HB, 0], tip(1), tip(-1), [0, 0, BZ + NL]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  /** A round bar from a to b, radius r: its hull, and its end ring at b. */
  function bar(a, b, r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d), e = d.map((x) => x / n);
    let u = Math.abs(e[2]) > 0.9 ? [1, 0, 0] : [-e[1], e[0], 0];
    const un = Math.hypot(...u); u = u.map((x) => x / un);
    const v = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]];
    const ring = (c, rr) => Array.from({ length: 24 }, (_, i) => {
      const t = (i / 24) * Math.PI * 2;
      return P(...[0, 1, 2].map((j) => c[j] + rr * (Math.cos(t) * u[j] + Math.sin(t) * v[j])));
    });
    return { sil: poly(hull(ring(a, r).concat(ring(b, r)))), end: ring(b, r) };
  }

  // the rack: two posts at the back and the rail the neck leans on
  const B0 = [-HB + 4 - 24 * U[0], -HB + 4 - 24 * U[1]], B1 = [-HB + 4 + 24 * U[0], -HB + 4 + 24 * U[1]];
  for (const b of [B0, B1]) put(solid(g), prism(P, front, disc(b[0], b[1], 2.6, 20), disc(b[0], b[1], 1.6, 20), 0, 64));
  const rail = bar([B0[0], B0[1], 60], [B1[0], B1[1], 60], 2.2);
  put(solid(g), { sil: rail.sil, crease: poly(rail.end) });
  const [hr, hi] = rings(-HB, -HB, HB, HB, 9, 2);
  put(solid(g), prism(P, front, hr, hi, 0, ZH));
  mk("path", { d: poly(disc(0, 0, BR - 3).map((q) => P(q.u, q.v, ZH))), class: "nf lo" }, g);

  const neck = mk("path", { class: "sil" }, g), bulb = mk("path", { class: "sil" }, g), lip = mk("path", { class: "nf" }, g);
  // a sphere's outline is a circle of radius BR on screen
  const bc = P(0, 0, BZ), ball = Array.from({ length: 64 }, (_, i) => { const t = (i / 64) * Math.PI * 2; return [bc[0] + BR * C.S * Math.cos(t), bc[1] + BR * C.S * Math.sin(t)]; });
  bulb.setAttribute("d", poly(ball));

  const ang = spring(REST * top);
  let last = NaN, over = false;
  function draw() {
    if (ang.x === last) return;
    last = ang.x;
    const a = (ang.x * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a);
    const end = [NL * s * U[0], NL * s * U[1], BZ + NL * c];
    const nk = bar([0, 0, BZ], end, NR);
    neck.setAttribute("d", nk.sil);
    const mouth = bar([0, 0, BZ], [end[0] + 2 * s * U[0], end[1] + 2 * s * U[1], end[2] + 2 * c], NR + 1.4);
    lip.setAttribute("d", poly(mouth.end));
  }
  const L = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(L.unregister);

  const xl = P(-HB, HB, 0)[0], xr = P(HB, -HB, 0)[0];
  function set(on, f) {
    over = on;
    ang.t = on ? (2 * f - 1) * top : REST * top;
    neck.classList.toggle("hi", on); bulb.classList.toggle("hi", on); lip.classList.toggle("hi", !on);
    read.textContent = on ? `${Math.round(ang.t)}°` : "rest";
    L.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (Math.hypot(x, y) > HB + 50) return over && set(false);
      set(true, clamp((p[0] - xl) / (xr - xl), 0, 1));
    },
    leave: () => set(false),
  }));
  bag.add(() => svg.replaceChildren());
  set(false);
  draw();
  return { set: (v) => { const f = over ? (ang.t / top + 1) / 2 : 0; top = v; set(over, f); }, destroy: bag.dispose };
}

hairline({
  name: "kjeldahl",
  means: "A Kjeldahl digestion flask on its rack: the long-necked flask tilts on its bulb to the angle the pointer sets across it.",
  rules: [1, 3, 5, 8],
  range: [20, 40, 60],
  tour: [[120, 215], [280, 215], [200, 142], null],
  mount,
});

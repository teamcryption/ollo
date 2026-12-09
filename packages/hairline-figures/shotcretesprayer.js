/**
 * Shotcrete sprayer: a four-wheeled tunnel carrier with its cab at the back, a
 * turret, and a spray boom ending in a bent nozzle. The pointer is the rock
 * face to be sprayed: the boom slews toward it on a spring, and the dashed
 * spray falls where it points. At rest the boom stands at -34°, the nozzle
 * bright. The slider is how quickly the boom follows.
 *
 * The pattern: one continuous angle (spotlights' aim, on one tube); the hit
 * is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Q = [6, 0, 27], LB = 58, EL = 18, AMAX = 70, AREST = -34;
const rad = (d) => (d * Math.PI) / 180;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  let P;
  /** A round tube from a to b, radius r, as its hull. */
  function tube(a, b, r) {
    let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const n = Math.hypot(...d); d = d.map((x) => x / n);
    const ref = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    let u = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]];
    const un = Math.hypot(...u); u = u.map((x) => x / un);
    const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
    const ring = (c) => Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
    return poly(hull(ring(a).concat(ring(b))));
  }
  const ends = (a) => {
    const d = [Math.cos(rad(EL)) * Math.cos(rad(a)), Math.cos(rad(EL)) * Math.sin(rad(a)), Math.sin(rad(EL))];
    const t = [Q[0] + LB * d[0], Q[1] + LB * d[1], Q[2] + LB * d[2]];
    const n = [t[0] + 6 * Math.cos(rad(a)), t[1] + 6 * Math.sin(rad(a)), t[2] - 9];
    const gr = [n[0] + 16 * Math.cos(rad(a)), n[1] + 16 * Math.sin(rad(a)), 0];
    return { t, n, gr, s: [-Math.sin(rad(a)), Math.cos(rad(a))] };
  };
  const ext = [[-36, -22, 0], [36, 22, 0], [36, -22, 0], [-36, 22, 0], [-36, 0, 37]];
  for (const a of [-AMAX, -35, 0, 35, AMAX]) { const e = ends(a); ext.push(e.t, [e.gr[0] + 8, e.gr[1] + 8, 0], [e.gr[0] - 8, e.gr[1] - 8, 0]); }
  fit(C, ext, 200, 166);
  P = proj(C); const front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const wheel = (x, y) => { mk("path", { class: "sil", d: tube([x, y - 2.5, 7.5], [x, y + 2.5, 7.5], 7.5) }, g); };
  wheel(-23, -15); wheel(23, -15);
  box(-36, -13, 36, 13, 4, 1.2, 8, 17);
  wheel(-23, 15); wheel(23, 15);
  box(-36, -12, -15, 12, 4, 1.2, 17, 37);
  box(-12, -9, -2, 9, 2.5, 0.8, 17, 25);
  put(solid(g), prism(P, front, disc(Q[0], 0, 7), disc(Q[0], 0, 5.8), 17, 24));
  const spray = mk("path", { class: "dash nf" }, g);
  const boom = mk("path", { class: "sil" }, g), knuckle = mk("path", { class: "sil" }, g);
  const nozzle = mk("path", { class: "sil hi" }, g);

  const a = spring(AREST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(a.x - drawn) < 0.01) return;
    drawn = a.x;
    const e = ends(a.x);
    boom.setAttribute("d", tube([Q[0], 0, 24], e.t, 2.8));
    knuckle.setAttribute("d", tube(e.t, e.t.map((v, j) => v + [0, 0, 1][j] * 0.01), 3.6));
    nozzle.setAttribute("d", tube(e.t, e.n, 1.6));
    let d = "";
    for (const k of [-1, 0, 1]) d += seg(P(...e.n), P(e.gr[0] + k * 8 * e.s[0], e.gr[1] + k * 8 * e.s[1], 0));
    spray.setAttribute("d", d);
  }
  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(deg) {
    a.t = deg == null ? AREST : deg;
    read.textContent = deg == null ? "rest" : `${Math.round(deg)}°`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), dx = x - Q[0], dy = y, r = Math.hypot(dx, dy);
      aim(r > 130 || r < 8 ? null : clamp((Math.atan2(dy, dx) * 180) / Math.PI, -AMAX, AMAX));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { a.k = 100 * v; a.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "shotcretesprayer",
  means: "A shotcrete sprayer: its spray boom slews toward the pointer, and the dashed spray lands where it points.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[221, 221], [330, 180], [130, 240], null],
  mount,
});

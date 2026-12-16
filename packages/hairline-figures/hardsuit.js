/**
 * Diving hardsuit: an atmospheric diving suit standing on the sea floor, a
 * domed helmet with a viewport, a barrel torso, jointed legs, one arm at its
 * side and one working arm with a claw. The pointer is what to reach for: the
 * working arm swings to face it and stretches out the farther it is, on
 * springs. At rest the arm is half out, its claw bright. Slider: the spring.
 *
 * The pattern: a continuous aim (spotlights' spring, on an angle); the hit is
 * on the floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, hull, lerp, poly, open, proj, rad, ringAt, unproj, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const L = [Math.SQRT1_2, -Math.SQRT1_2], F = [Math.SQRT1_2, Math.SQRT1_2];
const SH = [14 * L[0], 14 * L[1], 44], UA = 15, FA = 13, REST = [20, 0.5];
const at = (o, l, f, z) => [o[0] + l * L[0] + f * F[0], o[1] + l * L[1] + f * F[1], z];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.2);
  fit(C, [[-26, -26, 0], [26, 26, 0], [36, -36, 40], [-30, 30, 30], [0, 0, 62], [30, 30, 50]], 200, 166);
  const P = proj(C), o = P(0, 0, 0), sc = Math.hypot(P(0, 0, 1)[0] - o[0], P(0, 0, 1)[1] - o[1]) / Math.sqrt(0.75);
  const g = mk("g", {}, svg);
  const tube = (a, b, r1, r2, n = 20) => {
    let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const len = Math.hypot(...d) || 1; d = d.map((x) => x / len);
    const w = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    let u = [d[1] * w[2] - d[2] * w[1], d[2] * w[0] - d[0] * w[2], d[0] * w[1] - d[1] * w[0]]; const un = Math.hypot(...u); u = u.map((x) => x / un);
    const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
    const ring = (c, r) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
    return poly(hull(ring(a, r1).concat(ring(b, r2))));
  };
  const ball = (c, r) => { const q = P(...c); return poly(Array.from({ length: 24 }, (_, i) => [q[0] + r * sc * Math.cos((i / 24) * 2 * Math.PI), q[1] + r * sc * Math.sin((i / 24) * 2 * Math.PI)])); };
  const path = (d, cls = "sil") => mk("path", { d, class: cls }, g);
  // floor pad, legs and boots
  path(poly(ringAt(P, circ(26, 48), 0)), "nf dash");
  for (const l of [-6, 6]) { path(tube(at([0, 0], l, 2, 0), at([0, 0], l, 2, 3), 5.5, 5.5)); path(tube(at([0, 0], l, 0, 3), at([0, 0], l, 0, 24), 4.6, 5)); path(ball(at([0, 0], l, 0, 13), 5.2)); }
  // torso and helmet
  const torso = [[22, 10], [30, 13], [40, 13], [47, 11]].flatMap(([z, r]) => ringAt(P, circ(r, 32), z));
  path(poly(hull(torso)));
  path(open(ringAt(P, circ(12.6, 32).filter((q) => q.u + q.v > 0), 30)), "nf lo");
  const dome = []; for (let i = 0; i <= 6; i++) { const t = (i / 6) * (Math.PI / 2); dome.push(...ringAt(P, circ(8.5 * Math.cos(t) + 0.01, 24), 47 + 11 * Math.sin(t))); }
  path(poly(hull(dome)));
  const vp = at([0, 0], 0, 7.6, 54);
  path(poly(Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * 2 * Math.PI; return P(...at(vp, 3.4 * Math.cos(t), 0, 54 + 3.4 * Math.sin(t))); })), "nf lo");
  // the arm at rest by its side
  const ls = at([0, 0], -14, 0, 44), le = at([0, 0], -16, 4, 32), lw = at([0, 0], -15, 8, 22);
  path(ball(ls, 5)); path(tube(ls, le, 4, 3.6)); path(ball(le, 4)); path(tube(le, lw, 3.6, 3.2));
  // the working arm
  const sh = path(""), ua = path(""), el = path(""), fa = path(""), claw = path("", "nf hi");
  const th = spring(REST[0], { k: 100 * value, c: 18 * Math.sqrt(value) }), ex = spring(REST[1], { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "";

  function draw() {
    const key = th.x.toFixed(2) + ex.x.toFixed(3);
    if (key === last) return;
    last = key;
    const a = rad(th.x), dx = Math.cos(a), dy = Math.sin(a), pu = lerp(-0.85, -0.15, ex.x), pf = lerp(0.45, 0, ex.x);
    const dir = (p) => { const c = Math.sqrt(1 - p * p); return [dx * c, dy * c, p]; };
    const du = dir(pu), df = dir(pf);
    const e = SH.map((s, j) => s + UA * du[j]), w = e.map((s, j) => s + FA * df[j]);
    sh.setAttribute("d", ball(SH, 5.2));
    ua.setAttribute("d", tube(SH, e, 4.2, 3.8));
    el.setAttribute("d", ball(e, 4.2));
    fa.setAttribute("d", tube(e, w, 3.8, 3.2));
    const s = [-dy, dx], tip = (k) => [w[0] + df[0] * 6 + s[0] * k, w[1] + df[1] * 6 + s[1] * k, w[2] + df[2] * 6];
    const mid = (k) => [w[0] + df[0] * 2 + s[0] * k * 2.6, w[1] + df[1] * 2 + s[1] * k * 2.6, w[2] + 1];
    claw.setAttribute("d", open([P(...w), P(...mid(1)), P(...tip(1.2))]) + open([P(...w), P(...mid(-1)), P(...tip(-1.2))]));
  }

  const B = register(stage, (dt) => { const m1 = stepS(th, dt), m2 = stepS(ex, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);

  function set(t) {
    const over = t != null;
    [th.t, ex.t] = over ? t : REST;
    fa.classList.toggle("hi", over);
    read.textContent = over ? Math.round(t[0] - 45) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), dx = x - SH[0], dy = y - SH[1], r = Math.hypot(dx, dy);
      if (r > 110) return set(null);
      let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (deg < -135) deg += 360;
      set([clamp(deg, -80, 100), clamp(r / 60, 0.2, 1)]);
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { th.k = ex.k = 100 * v; th.c = ex.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "hardsuit",
  means: "A diving hardsuit on the sea floor: its jointed arm swings toward the pointer and reaches out with its claw.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[322, 245], [210, 295], [60, 270], null],
  mount,
});

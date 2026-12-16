/**
 * Leyden jar: a glass jar coated with foil up to its shoulder, a lid with a
 * brass rod rising to a ball knob, and a discharger: a bent rod with a ball
 * at each end and an insulated handle, one ball resting on the outer foil.
 * The nearer the pointer comes to the knob, the further the discharger swings
 * over toward it, about the ball on the foil; close in, a spark jumps the
 * last gap. At rest the discharger leans away, bright. The slider is reach.
 *
 * The pattern: one continuous swing on a spring; the hit is the distance to
 * the knob, which never moves.
 */
const {
  Cam, circ, clamp, fit, hull, lerp, open, poly, prism, proj, ringAt, run, spring, stepS,
  disposer, mk, pointer, register, put, solid,
} = HL;

const JR = 14, JH = 40, K = [0, 66], KR = 5, P0 = [18, 14], L = 48, BUL = 14, BR = 2.6, TREST = 24;
const D = Math.hypot(K[0] - P0[0], K[1] - P0[1]), PHI = Math.atan2(K[0] - P0[0], K[1] - P0[1]) * 180 / Math.PI;
const GAP = KR + BR + 5;
const T1 = PHI + Math.acos((D * D + L * L - GAP * GAP) / (2 * D * L)) * 180 / Math.PI;
const disc = (r, n = 40) => circ(r, n);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 3.1);
  fit(C, [[-15, -15, 0], [15, 15, 0], [15, -15, 0], [-15, 15, 0], [0, 0, K[1] + KR], [40, 0, 60], [57, 0, 22], [44, 0, 44]], 200, 166);
  const P = proj(C), front = HL.facing(C);
  const ball = (x, z, r) => {
    const [cx, cy] = P(x, 0, z), pts = [];
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; pts.push([cx + r * C.S * Math.cos(a), cy + r * C.S * Math.sin(a)]); }
    return pts;
  };
  const g = mk("g", {}, svg);
  const jar = solid(g), jp = prism(P, front, disc(JR), disc(JR - 1.4), 0, JH);
  put(jar, { sil: jp.sil, crease: jp.crease + open(ringAt(P, run(disc(JR), front), 26)) });
  put(solid(g), prism(P, front, disc(JR + 1.5), disc(JR), JH, JH + 3));
  put(solid(g), prism(P, front, disc(1.3, 16), disc(0.8, 16), JH + 3, K[1] - KR + 1));
  mk("path", { class: "sil", d: poly(ball(K[0], K[1], KR)) }, g);
  const handle = mk("path", { class: "sil" }, g);
  const arm = mk("path", { class: "nf sil hi" }, g);
  const balls = mk("path", { class: "sil hi" }, g);
  const spark = mk("path", { class: "nf hi" }, g);

  const th = spring(TREST);
  let drawn = NaN;
  function draw() {
    const t = th.x;
    if (Math.abs(t - drawn) < 1e-3) return;
    drawn = t;
    const a = t * Math.PI / 180, d = [Math.sin(a), Math.cos(a)], n = [Math.cos(a), -Math.sin(a)];
    const at = (s, u = BUL * Math.sin(Math.PI * s)) => [P0[0] + L * s * d[0] + u * n[0], P0[1] + L * s * d[1] + u * n[1]];
    const pts = [];
    for (let i = 0; i <= 20; i++) { const [x, z] = at(i / 20); pts.push(P(x, 0, z)); }
    arm.setAttribute("d", open(pts));
    const [mx, mz] = at(0.5), hx = mx + 16 * n[0], hz = mz + 16 * n[1];
    handle.setAttribute("d", poly(hull(ball(mx + 3 * n[0], mz + 3 * n[1], 2.2).concat(ball(hx, hz, 2.2)))));
    const [ex, ez] = at(1);
    balls.setAttribute("d", poly(ball(P0[0], P0[1], BR)) + poly(ball(ex, ez, BR)));
    const close = clamp((TREST - t) / (TREST - T1), 0, 1);
    if (close < 0.97) { spark.setAttribute("d", ""); return; }
    const vx = K[0] - ex, vz = K[1] - ez, vl = Math.hypot(vx, vz), ux = vx / vl, uz = vz / vl, zz = [];
    for (let i = 0; i <= 4; i++) {
      const s = lerp(BR, vl - KR, i / 4), o = i % 4 === 0 ? 0 : (i % 2 ? 1.1 : -1.1);
      zz.push(P(ex + ux * s - uz * o, 0, ez + uz * s + ux * o));
    }
    spark.setAttribute("d", open(zz));
  }
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  const anchor = P(K[0], 0, K[1]);
  function aim(t) {
    th.t = t == null ? TREST : clamp(TREST - (TREST - T1) * t * reach, T1, TREST);
    read.textContent = t == null ? "rest" : Math.round(30 * clamp((TREST - th.t) / (TREST - T1), 0, 1)) + " kV";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const dd = Math.hypot(p[0] - anchor[0], p[1] - anchor[1]);
      aim(dd > 150 ? null : clamp(1 - (dd - 18) / 110, 0, 1));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { reach = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "leydenjar",
  means: "A Leyden jar: the discharger swings over toward the brass knob as the pointer nears, and close in a spark jumps the gap.",
  rules: [1, 3, 5],
  range: [0.6, 1, 1],
  tour: [[258, 128], [215, 95], [170, 68], null],
  mount,
});

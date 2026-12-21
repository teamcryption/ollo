/**
 * Rehab gym: one rubber floor holding a pair of parallel bars on their low
 * platform, a treadmill with its console behind them, a two-step training
 * stair and a big therapy ball. A patient walks between the bars, a hand on
 * each rail. The pointer is where along the bars they walk to: they stride
 * there, legs swinging as they go. At rest they stand a third of the way in,
 * bright. The slider is the stride.
 *
 * The pattern: a continuous position (a spring); the hit is the bars' own
 * resting line, read along the screen.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 2.3, X0 = -36, X1 = 36, RZ = 30, RY = 10, REST = 0.3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stride = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-62, 34, -4], [58, -58, -4], [58, 34, -4], [-62, -58, 0], [X0, 0, 46], [X1, 0, 46], [15, -40, 38]], 200, 166);
  const P = proj(C), front = facing(C);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const s = solid(to), m = Math.min(x1 - x0, y1 - y0), [a, b] = rings(x0, y0, x1, y1, r, Math.min(1.2, m * 0.3));
    put(s, prism(P, front, a, b, z0, z1));
    return s;
  };
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const drum = (to, x, y, R, z0, z1) => put(solid(to), prism(P, front, at(circ(R, 24), x, y), null, z0, z1));
  const ball = (p, r) => { const [a, b] = P(...p); return Array.from({ length: 20 }, (_, i) => [a + r * S * Math.cos(i * Math.PI / 10), b + r * S * Math.sin(i * Math.PI / 10)]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const g = mk("g", {}, svg);
  box(g, -62, -58, 58, 34, -4, 0, 10);
  // the treadmill: deck and belt, two uprights, console and handle bar
  box(g, -42, -50, 16, -30, 0, 7, 4);
  mk("path", { class: "nf lo", d: poly([P(-38, -46, 7), P(12, -46, 7), P(12, -34, 7), P(-38, -34, 7)]) }, g);
  drum(g, 14, -48, 1.3, 7, 34);
  drum(g, 14, -32, 1.3, 7, 34);
  box(g, 11, -50, 19, -30, 32, 38, 2);
  mk("path", { class: "sil", d: bar([[10, -48, 30], [10, -32, 30]], 1.2) }, g);
  // the training stair
  box(g, 28, -52, 50, -32, 0, 7, 2);
  box(g, 39, -52, 50, -32, 7, 14, 2);
  // the bars' platform and the far rail
  box(g, -48, -16, 48, 16, 0, 2.5, 4);
  const rail = (y) => {
    for (const x of [-44, 0, 44]) drum(g, x, y, 1.2, 2.5, RZ);
    mk("path", { class: "sil", d: bar([[-46, y, RZ], [46, y, RZ]], 1.4) }, g);
  };
  rail(-RY);
  // the patient, painted between the rails
  const grp = mk("g", {}, g), part = () => mk("path", { class: "sil hi" }, grp);
  const farLeg = part(), farArm = part(), torso = part(), head = part(), nearLeg = part(), nearArm = part();
  rail(RY);
  // the therapy ball, nearest
  mk("path", { class: "sil", d: bar([[-46, 22, 9]], 9) }, g);
  mk("path", { class: "nf lo", d: poly(circ(6, 24).map((q) => { const [a, b] = P(-46, 22, 9); return [a + q.u * S * 0.9 - 3, b + q.v * S * 0.35 - 6]; })) }, g);

  const pos = spring(REST);
  let last = "", over = null;
  const leg = (u, y, sw) => {
    const hip = [u, y, 22], foot = [u + sw, y, 3.5], knee = [u + sw / 2 + 1.5, y, 12.5];
    return bar([hip, knee], 1.9) + bar([knee, foot], 1.7) + bar([foot, [foot[0] + 2.5, y, 3.5]], 1.4);
  };
  function draw() {
    const key = pos.x.toFixed(4) + stride;
    if (key === last) return;
    last = key;
    const u = X0 + pos.x * (X1 - X0), sw = stride * Math.sin(u * 0.35);
    farLeg.setAttribute("d", leg(u, -2.6, -sw));
    farArm.setAttribute("d", bar([[u, -5, 35], [u + 2, -8, 32.5]], 1.3) + bar([[u + 2, -8, 32.5], [u + 4, -RY, RZ + 1.6]], 1.2));
    torso.setAttribute("d", bar([[u, -2.6, 23], [u, 2.6, 23], [u + 0.6, -3.4, 34.5], [u + 0.6, 3.4, 34.5]], 2.6));
    head.setAttribute("d", bar([[u + 0.8, 0, 41.5]], 3.6));
    nearLeg.setAttribute("d", leg(u, 2.6, sw));
    nearArm.setAttribute("d", bar([[u, 5, 35], [u + 2, 8, 32.5]], 1.3) + bar([[u + 2, 8, 32.5], [u + 4, RY, RZ + 1.6]], 1.2));
  }
  const B = register(stage, (dt) => { const m = stepS(pos, dt); draw(); return m; });
  bag.add(B.unregister);
  const a = P(X0, 0, RZ), b = P(X1, 0, RZ), dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
  function retarget() {
    pos.t = over ?? REST;
    read.textContent = over === null ? "rest" : (over * 3).toFixed(1) + "m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const t = ((sx - a[0]) * dx + (sy - a[1]) * dy) / L2, ex = a[0] + dx * t, ey = a[1] + dy * t;
      over = t < -0.15 || t > 1.15 || Math.hypot(sx - ex, sy - ey) > 55 ? null : clamp(t, 0, 1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { stride = v; last = ""; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "physiotherapygym",
  means: "A rehab gym with parallel bars and a treadmill: the patient walks between the bars to where the pointer is.",
  rules: [1, 3, 5, 8],
  range: [0, 6, 9],
  tour: [[143, 105], [184, 126], [233, 150], null],
  mount,
});

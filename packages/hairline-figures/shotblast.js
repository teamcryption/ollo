/**
 * Shot blast cabinet: a steel cabinet on four legs over a hopper, a glass
 * window on its front face and two glove ports under it. Behind the glass the
 * blast nozzle hangs from its hose; the pointer is where the shot should go,
 * and the nozzle swings to aim at it on a spring, the pressure rising as it
 * nears. At rest the nozzle points a little left at the grate, bright. The
 * slider is how far the nozzle may swing.
 *
 * The pattern: a continuous aim (spotlights); the hit is on the cabinet's
 * front plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, circ, fillet, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -30, X1 = 30, Y0 = -40, Y1 = 40, ZB = 34, ZT = 96, PZ = 86, NL = 24, REST = 0.35;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[X0, Y0, 0], [X1, Y1, 0], [X1, Y0, 0], [X0, Y1, 0], [X0, Y0, ZT], [X1, Y1, ZT]], 200, 166);
  const P = proj(C), front = facing(C), F = (y, z) => P(X1, y, z);
  const g = mk("g", {}, svg);
  const leg = (x, y) => { const [r, i] = rings(x - 2.5, y - 2.5, x + 2.5, y + 2.5, 1.2, 0.6); put(solid(g), prism(P, front, r, i, 0, ZB)); };
  leg(X0 + 4, Y0 + 4); leg(X1 - 4, Y0 + 4); leg(X0 + 4, Y1 - 4);
  const foot = rrect(-8, -8, 8, 8, 3, 8), top = rrect(X0 + 5, Y0 + 5, X1 - 5, Y1 - 5, 6, 8);
  mk("path", { class: "sil", d: poly(hull(ringAt(P, foot, 12).concat(ringAt(P, top, ZB)))) }, g);
  put(solid(g), prism(P, front, ...rings(-5, -5, 5, 5, 2, 0.8), 4, 12));
  leg(X1 - 4, Y1 - 4);
  const [br, bi] = rings(X0, Y0, X1, Y1, 6, 1.8);
  put(solid(g), prism(P, front, br, bi, ZB, ZT));
  // the front face: window, grate, glove ports
  const face = (ring) => ring.map((q) => F(q.u, q.v));
  mk("path", { class: "nf lo", d: poly(face(rrect(-32, 52, 32, 92, 5, 5))) + seg(F(-28, 58), F(28, 58)) + seg(F(-24, 61), F(24, 61)) }, g);
  mk("path", { class: "nf lo", d: [-16, 16].map((y) => poly(face(circ(6, 24).map((q) => ({ u: y + q.u, v: 44 + q.v }))))).join("") }, g);
  const hose = mk("path", { class: "nf lo" }, g);
  const spray = mk("path", { class: "nf dash" }, g);
  const noz = mk("path", { class: "sil hi" }, g);
  const sp = spring(REST);
  let last = NaN;

  function draw() {
    const a = sp.x;
    if (a === last) return;
    last = a;
    const d = [Math.sin(a), -Math.cos(a)], n = [Math.cos(a) * 2.4, Math.sin(a) * 2.4];
    const tip = [d[0] * NL, PZ + d[1] * NL];
    const q = [[-n[0], PZ - n[1]], [n[0], PZ + n[1]], [tip[0] + n[0] * 0.6, tip[1] + n[1] * 0.6], [tip[0] - n[0] * 0.6, tip[1] - n[1] * 0.6]];
    noz.setAttribute("d", poly(fillet(q.map(([y, z]) => F(y, z)), [1.2, 1.2, 0.8, 0.8], 3)));
    hose.setAttribute("d", open([F(-26, 92), F(-14, 90), F(-4, PZ + 4), F(0, PZ)]));
    const fan = [-0.22, 0.22].map((o) => F(tip[0] + Math.sin(a + o) * 12, tip[1] - Math.cos(a + o) * 12));
    spray.setAttribute("d", seg(F(...tip), fan[0]) + seg(F(...tip), fan[1]));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on the front plane x = X1, solved from P's linear map
  const o = F(0, 0), ey = [F(1, 0)[0] - o[0], F(1, 0)[1] - o[1]], ez = [F(0, 1)[0] - o[0], F(0, 1)[1] - o[1]];
  const det = ey[0] * ez[1] - ey[1] * ez[0];
  function aim(p) {
    if (!p) { sp.t = REST; read.textContent = "rest"; B.wake(); return; }
    const dx = p[0] - o[0], dy = p[1] - o[1];
    const y = (dx * ez[1] - dy * ez[0]) / det, z = (ey[0] * dy - ey[1] * dx) / det;
    if (y < Y0 - 20 || y > Y1 + 20 || z < 10 || z > ZT + 20) return aim(null);
    const lim = maxA * Math.PI / 3, dist = Math.hypot(y, PZ - z);
    sp.t = clamp(Math.atan2(y, PZ - z), -lim, lim);
    read.textContent = (4 + 3 * clamp(1 - dist / 90, 0, 1)).toFixed(1) + " bar";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { maxA = v; }, destroy: bag.dispose };
}

hairline({
  name: "shotblast",
  means: "A shot blast cabinet: behind the glass, the blast nozzle swings to aim where the pointer is, the pressure rising as it nears.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.3],
  tour: [[228, 139], [262, 150], [186, 160], null],
  mount,
});

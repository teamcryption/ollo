/**
 * Faraday motor: a cup of mercury on a base, an upright bar magnet standing
 * in it, and a stand whose arm hangs a wire over the cup, its loose end
 * dipping in the mercury. The pointer brings the current: the wire circles
 * the magnet, faster the nearer the pointer is to the cup, and settles back
 * to its place when the pointer leaves. At rest the wire hangs to the front
 * left, bright. The slider is the top speed.
 *
 * The pattern: ambient motion only while the pointer is near (a spring on
 * the speed); the hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, open, poly, prism, proj, rings, ringAt, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 2.55, ZB = 6, RC = 16, ZC = 18, ZM = 40, ZA = 72, PX = -30, RHO = 10, REST = Math.PI * 0.62;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-38, -22, 0], [24, 22, 0], [24, -22, 0], [-38, 22, 0], [PX, 0, ZA + 4], [3, 0, ZA + 4]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-38, -22, 24, 22, 7, 2);
  put(solid(g), prism(P, front, br, bi, 0, ZB));
  const disc = (x, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x }));
  put(solid(g), prism(P, front, disc(PX, 4.5), disc(PX, 3.5), ZB, ZB + 3));
  put(solid(g), prism(P, front, disc(PX, 2.4, 16), disc(PX, 1.6, 16), ZB + 3, ZA));
  // the cup and the mercury in it
  put(solid(g), prism(P, front, circ(RC + 2, 48), circ(RC + 1, 48), ZB, ZB + 2));
  put(solid(g), prism(P, front, circ(RC, 48), circ(RC - 1.6, 48), ZB + 2, ZC));
  mk("path", { class: "nf lo", d: poly(ringAt(P, circ(RC - 2.6, 48), ZC - 1)) }, g);
  const magnet = mk("g", {}, g);
  const [mr, mi] = rings(-2.8, -2.8, 2.8, 2.8, 1, 0.6);
  put(solid(magnet), prism(P, front, mr, mi, ZC - 1, ZM));
  mk("path", { class: "nf lo", d: open(ringAt(P, run(mr, front), (ZC + ZM) / 2)) }, magnet);
  const wg = mk("g", {}, g), wire = mk("path", { class: "nf hi" }, wg), bead = mk("path", { class: "hi" }, wg);
  const [ar, ai] = rings(PX - 2.5, -2, 3, 2, 1.2, 0.5);
  put(solid(g), prism(P, front, ar, ai, ZA, ZA + 4));

  const w = spring(0);
  let th = REST, back = spring(REST), over = null, last = NaN, inFront = null;
  function draw() {
    if (th === last) return;
    last = th;
    const x = RHO * Math.cos(th), y = RHO * Math.sin(th), e = P(x, y, ZC);
    wire.setAttribute("d", seg(P(0, 0, ZA), e) + seg(P(0, 0, ZA), P(0, 0, ZA - 3)));
    bead.setAttribute("d", poly(Array.from({ length: 14 }, (_, i) => { const t = (i / 14) * Math.PI * 2; return [e[0] + 1.6 * S * Math.cos(t), e[1] + 0.8 * S * Math.sin(t)]; })));
    const f = x + y > 0;
    if (f !== inFront) { inFront = f; f ? magnet.after(wg) : magnet.before(wg); }
  }
  const B = register(stage, (dt) => {
    const m = stepS(w, dt);
    if (over) th += w.x * dt; else { stepS(back, dt); th = back.x; }
    draw();
    return over !== null || m || Math.abs(back.x - back.t) > 1e-3;
  });
  bag.add(B.unregister);

  function retarget(was) {
    if (over) {
      w.t = 2 * Math.PI * 2 * top * clamp(1 - Math.hypot(over[0], over[1]) / 90, 0.1, 1);
      read.textContent = Math.round((w.t * 60) / (2 * Math.PI)) + " rpm";
    } else {
      if (was) { const k = Math.round((th - REST) / (2 * Math.PI)); back = spring(th); back.t = REST + 2 * Math.PI * k; w.x = 0; w.t = 0; }
      read.textContent = "rest";
    }
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const was = over, [x, y] = unproj(C, p[0], p[1], 0); over = Math.hypot(x, y) > 95 ? null : [x, y]; retarget(was); },
    leave: () => { const was = over; over = null; retarget(was); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return { set: (v) => { top = v; if (over) retarget(over); }, destroy: bag.dispose };
}

hairline({
  name: "faradaymotor",
  means: "Faraday's motor: a wire hung over a cup of mercury circles the magnet in it, faster as the pointer nears the cup.",
  rules: [1, 3, 5, 7],
  range: [0.5, 1, 2],
  tour: [[220, 262], [160, 225], [270, 250], null],
  mount,
});

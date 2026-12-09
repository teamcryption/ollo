/**
 * Cyclone separator: a tall drum on four legs, a tangential inlet duct at its
 * shoulder, an outlet pipe on top, a cone narrowing to a neck over a dust bin.
 * As the pointer nears, the dust spiral runs further down the cone and the
 * bin fills, its level a bright line on the bin's face. At rest a short
 * spiral and a low level. The slider is how full the bin gets.
 *
 * The pattern: one object answering how near the pointer is (spring); the
 * hit is the rest pose's screen centre, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, run, seg,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const RB = 19, ZB = 34, ZN = 42, ZC = 92, ZT = 124, RC = 24, TURNS = 3.6;
const LEG = [[1, 0], [0, 1], [-1, 0], [0, -1]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let full = value;
  const C = Cam(45, 0.5, 1.6);
  fit(C, [[-40, -40, 0], [40, 40, 0], [40, -40, 0], [-40, 40, 0], [0, 0, ZT + 14], [60, 24, ZC + 30]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [gr, gi] = rings(-40, -40, 40, 40, 8, 2);
  put(solid(g), prism(P, front, gr, gi, 0, 4));
  const leg = ([dx, dy]) => seg(P(dx * (RC + 9), dy * (RC + 9), 4), P(dx * RC * 0.9, dy * RC * 0.9, ZC + 2));
  mk("path", { d: leg(LEG[2]) + leg(LEG[3]), class: "nf sil" }, g);
  // the dust bin, its level line, the neck
  put(solid(g), prism(P, front, circ(RB, 48), circ(RB - 1.4, 48), 4, ZB));
  const level = mk("path", { class: "nf hi" }, g);
  put(solid(g), prism(P, front, circ(3.5, 20), null, ZB, ZN + 1));
  // the cone: a solid whose top is larger than its foot
  const foot = circ(4, 24), top = circ(RC, 56);
  mk("path", { d: poly(hull(ringAt(P, foot, ZN).concat(ringAt(P, top, ZC)))), class: "sil" }, g);
  const spiral = mk("path", { class: "nf" }, g);
  mk("path", { d: leg(LEG[0]) + leg(LEG[1]), class: "nf sil" }, g);
  put(solid(g), prism(P, front, top, circ(RC - 1.6, 56), ZC, ZT));
  mk("path", { d: open(ringAt(P, run(top, front), ZC + 3)), class: "nf lo" }, g);
  put(solid(g), prism(P, front, circ(9, 32), circ(7.6, 32), ZT, ZT + 14));
  // the tangential inlet duct at the shoulder, on the near side
  const [dr, di] = rings(8, RC - 9, 58, RC, 1.5, 0.8);
  put(solid(g), prism(P, front, dr, di, ZC + 18, ZC + 30));
  mk("path", { d: poly([P(58, RC - 8, ZC + 19), P(58, RC - 1, ZC + 19), P(58, RC - 1, ZC + 29), P(58, RC - 8, ZC + 29)]), class: "nf lo" }, g);

  const sp = spring(0), Q = P(0, 0, 64);
  let last = NaN;
  function draw() {
    const f = sp.x;
    if (Math.abs(f - last) < 1e-3) return;
    last = f;
    const lv = 0.12 + 0.84 * f * full, depth = 0.22 + 0.78 * f;
    level.setAttribute("d", open(ringAt(P, run(circ(RB, 48), front), 5 + lv * (ZB - 7))));
    // the spiral on the cone's near face, from the shoulder down
    const n = 180, parts = [];
    let cur = [];
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * depth, z = ZC - t * (ZC - ZN), r = 4.5 + ((z - ZN) / (ZC - ZN)) * (RC - 4) + 0.3;
      const th = 0.6 + t * TURNS * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
      if (0.612 * (c + s) - 0.17 > 0) cur.push(P(r * c, r * s, z));
      else if (cur.length) { if (cur.length > 1) parts.push(open(cur)); cur = []; }
    }
    if (cur.length > 1) parts.push(open(cur));
    spiral.setAttribute("d", parts.join(""));
  }
  draw();

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(pt) {
    const d = pt ? Math.hypot(pt[0] - Q[0], pt[1] - Q[1]) : Infinity, on = d < 190;
    sp.t = on ? 1 - clamp((d - 30) / 150, 0, 1) : 0;
    read.textContent = on ? Math.round((0.12 + 0.84 * sp.t * full) * 100) + "%" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { full = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "cycloneseparator",
  means: "A cyclone separator on its legs: as the pointer nears, the dust spirals further down the cone and the bin below fills.",
  rules: [1, 3, 4, 8],
  range: [0.4, 0.8, 1],
  tour: [[200, 160], [240, 230], [150, 260], null],
  mount,
});

/**
 * Mercury arc rectifier: a round glass bulb on a stand, a mercury pool in its
 * neck below, and four glass anode arms reaching out and up, each capped by
 * its anode. The pointer picks an arm by where it stands: the arc strikes from
 * the pool to that arm's anode, drawn out on a 700ms ease, and the arm is
 * bright. At rest the arc burns to the near right arm.
 *
 * The pattern: one of many picked by screen distance to each part's rest
 * pose, which never moves.
 */
const {
  Cam, circ, fit, facing, hull, open, poly, prism, proj, rings, ringAt, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZB = 64, RB = 22, ZN = 36, RA = 4.2, L0 = 19, L1 = 48, UP = 0.42, FAV = 0, AMPS = [180, 240, 300, 360];
const AZ = [0, 90, 180, 270].map((a) => (a * Math.PI) / 180);
const JIT = [0, 1.6, -1.2, 1.8, -1.5, 1.1, -1.7, 1.2, -0.8, 0.6, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  const reachXY = L1 * Math.cos(UP) + 6;
  fit(C, [[reachXY, 0, ZB], [-reachXY, 0, ZB], [0, reachXY, ZB], [0, -reachXY, ZB], [24, 24, 0], [-24, -24, 0], [0, 0, ZB + L1 * Math.sin(UP) + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-24, -24, 24, 24, 6, 2);
  put(solid(g), prism(P, front, pr, pi, 0, 6));
  put(solid(g), prism(P, front, circ(6, 32), circ(5, 32), 6, 26));
  put(solid(g), prism(P, front, circ(12, 40), circ(10.8, 40), 26, 30));

  function tube(a, r0, r1, rad) {
    const d = [Math.cos(a) * Math.cos(UP), Math.sin(a) * Math.cos(UP), Math.sin(UP)];
    const u = [-Math.sin(a), Math.cos(a), 0], v = [-Math.cos(a) * Math.sin(UP), -Math.sin(a) * Math.sin(UP), Math.cos(UP)];
    const ring = (k, rr) => Array.from({ length: 24 }, (_, i) => {
      const t = (i / 24) * Math.PI * 2, q = (j) => [0, 0, ZB][j] + d[j] * k + rr * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
      return P(q(0), q(1), q(2));
    });
    return poly(hull(ring(r0, rad).concat(ring(r1, rad))));
  }
  const arms = AZ.map((a, k) => ({ k, a, near: Math.cos(a) + Math.sin(a) > 0.5, tip: P(Math.cos(a) * Math.cos(UP) * L1, Math.sin(a) * Math.cos(UP) * L1, ZB + Math.sin(UP) * L1) }));
  function drawArm(arm) {
    arm.g = mk("g", {}, g);
    mk("path", { class: "nf sil", d: tube(arm.a, L0, L1 - 4, RA) }, arm.g);
    arm.sil = mk("path", { class: "sil", d: tube(arm.a, L1 - 7, L1, RA + 1.4) }, arm.g);
  }
  arms.filter((m) => !m.near).forEach(drawArm);
  // the bulb and its neck are glass: dim outlines, no fill
  const prof = Array.from({ length: 13 }, (_, i) => { const t = -Math.PI / 2 + (i / 12) * Math.PI; return [RB * Math.cos(t) + 0.01, ZB + RB * Math.sin(t)]; });
  mk("path", { class: "nf sil", d: poly(hull(prof.flatMap(([r, z]) => ringAt(P, circ(r, 48), z)))) }, g);
  mk("path", { class: "nf lo", d: poly(hull(ringAt(P, circ(7, 32), 30).concat(ringAt(P, circ(7, 32), ZB - RB + 3)))) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, circ(5.5, 32), ZN)) }, g);
  const arc = mk("path", { class: "nf hi" }, g);
  arms.filter((m) => m.near).forEach(drawArm);

  const grow = tween(1);
  let act = -2, to = FAV, lastKey = "";
  function draw(now) {
    const s = tval(grow, now), key = to + ":" + s.toFixed(3);
    if (key === lastKey) return;
    lastKey = key;
    const a = AZ[to], LE = L1 - 7, e = [Math.cos(a) * Math.cos(UP) * LE, Math.sin(a) * Math.cos(UP) * LE, ZB + Math.sin(UP) * LE];
    const pts = JIT.map((j, i) => {
      const t = (i / (JIT.length - 1)) * s;
      return P(e[0] * t - Math.sin(a) * j, e[1] * t + Math.cos(a) * j, ZN + (e[2] - ZN) * t);
    });
    arc.setAttribute("d", open(pts.slice(0, Math.max(2, Math.ceil(s * (JIT.length - 1)) + 1))));
  }
  const B = register(stage, (_dt, now) => { draw(now); return !tdone(grow, now); });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    let best = -1, bd = 70;
    arms.forEach((m) => { const dd = Math.hypot(m.tip[0] - sx, m.tip[1] - sy); if (dd < bd) { bd = dd; best = m.k; } });
    return best;
  }
  function setActive(k) {
    if (k === act) return;
    act = k;
    const now = performance.now(), nt = k < 0 ? FAV : k;
    if (nt !== to) { to = nt; Object.assign(grow, tween(0)); tset(grow, 1, now, 0); }
    arms.forEach((m) => m.sil.classList.toggle("hi", m.k === nt));
    read.textContent = k < 0 ? "rest" : `${AMPS[k]} A`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: () => {}, destroy: bag.dispose };
}

hairline({
  name: "mercuryarc",
  means: "A mercury arc rectifier: the arc strikes from the mercury pool to the anode arm nearest the pointer.",
  rules: [1, 4, 5, 8],
  range: [0, 1, 1],
  tour: [[278, 105], [122, 105], [122, 27], null],
  mount,
});

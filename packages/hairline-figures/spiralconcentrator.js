/**
 * Spiral concentrator: a trough wound two and a half times round a central
 * column, a feed cup on top and a foot below. The pointer is where the slurry
 * has run to: its height on the column sets the flow, and the wet stretch of
 * the trough runs down from the feed to meet it, on a spring. At rest a
 * trickle wets the top turn, bright. The slider is the most the feed pours.
 *
 * The pattern: a continuous level (terrain's spring, on a run of segments);
 * the hit is on the column's fixed screen line, read as a height.
 */
const {
  Cam, circ, clamp, fit, facing, poly, prism, proj, seg, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const RI = 8, RO = 26, LIP = 3.2, ZT = 60, ZB = 8, TURNS = 2.5, N = 50, A0 = -2.2, REST = 7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let pour = value;
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[-RO, -RO, 0], [RO, RO, 0], [RO, -RO, 0], [-RO, RO, 0], [0, 0, ZT + 14]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(11, 40), circ(9.8, 40), 0, 3));

  // the trough in segments, painted back to front; the column between the far and near halves
  const at = (r, a, z) => P(r * Math.cos(a), r * Math.sin(a), z);
  const segs = [];
  for (let i = 0; i < N; i++) {
    const a0 = A0 - (i / N) * TURNS * Math.PI * 2, a1 = A0 - ((i + 1) / N) * TURNS * Math.PI * 2;
    const z0 = ZT - (i / N) * (ZT - ZB), z1 = ZT - ((i + 1) / N) * (ZT - ZB), am = (a0 + a1) / 2, zm = (z0 + z1) / 2;
    const mx = 17 * Math.cos(am), my = 17 * Math.sin(am);
    segs.push({ i, a0, a1, z0, z1, am, zm, near: mx + my >= 0, depth: 0.612 * (mx + my) + 0.5 * zm });
  }
  const draw = (s) => {
    const grp = mk("g", {}, g);
    const pts = [at(RI, s.a0, s.z0), at(RO, s.a0, s.z0), at(RO, s.a0, s.z0 + LIP), at(RO, s.a1, s.z1 + LIP), at(RO, s.a1, s.z1), at(RI, s.a1, s.z1)];
    mk("path", { class: "fo", d: poly(pts) }, grp);
    mk("path", { class: "nf lo", d: seg(pts[1], pts[4]) }, grp);
    mk("path", { class: "nf sil", d: seg(pts[0], pts[5]) + seg(pts[2], pts[3]) }, grp);
    s.dot = flatDot(grp, C, 1.3, "dot off");
    place(s.dot, at(15, s.am, s.zm + 0.3));
  };
  const byDepth = (p, q) => p.depth - q.depth;
  segs.filter((s) => !s.near).sort(byDepth).forEach(draw);
  put(solid(g), prism(P, front, circ(4, 32), circ(3, 32), 3, ZT + 6));
  segs.filter((s) => s.near).sort(byDepth).forEach(draw);
  const cup = solid(g);
  put(cup, prism(P, front, circ(8, 40), circ(6.8, 40), ZT + 6, ZT + 13));

  const flow = spring(REST);
  let wet = -1;
  function paint() {
    const n = Math.round(flow.x);
    if (n === wet) return;
    wet = n;
    for (const s of segs) s.dot.setAttribute("class", s.i < n ? "dot" : "dot off");
  }
  const B = register(stage, (dt) => { const m = stepS(flow, dt); paint(); return m; });
  bag.add(B.unregister);

  const [ax, ay0] = P(0, 0, 0), ay1 = P(0, 0, 1)[1];
  function retarget(z) {
    if (z == null) flow.t = REST;
    else flow.t = clamp(Math.round(((ZT - z) / (ZT - ZB)) * N * pour), 2, N);
    read.textContent = z == null ? "rest" : Math.round(20 + (flow.t / N) * 160) + " l/min";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const z = (ay0 - sy) / (ay0 - ay1);
      retarget(Math.abs(sx - ax) > RO * 3.4 || z < -6 || z > ZT + 20 ? null : z);
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return { set: (v) => { pour = v; }, destroy: bag.dispose };
}

hairline({
  name: "spiralconcentrator",
  means: "A spiral concentrator: the slurry runs down the spiral trough from the feed to the height of the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[200, 95], [200, 157], [200, 210], null],
  mount,
});

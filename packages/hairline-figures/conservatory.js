/**
 * Conservatory: a glazed room with a three-sided end, built against the back
 * wall of a house, on a dwarf wall, under a hipped glass roof. Five roof
 * vents hang from the ridge side of their panes. The vent under the pointer
 * swings up, and the others open less the farther round they are, staggered
 * from it, and the double doors below swing wide. At rest one vent stands
 * ajar, bright. The slider is the stagger.
 *
 * The pattern: one of many, hinged. A tween per vent; the pick is the vent
 * whose shut middle is nearest the pointer, so nothing that moves is tested.
 */
const {
  Cam, circ, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZD = 11, ZE = 40, ZR = 68, REST = [4, 9, 30, 8, 4], FAV = 2, OPEN = [66, 54, 42, 32, 24];
// footprint and eaves, round from the wall: the long side, the diagonal, the front, the far diagonal
const FOOT = [[88, 0], [88, 50], [70, 73], [30, 73], [12, 50], [12, 0]];
const EAVE = [[91, 0], [91, 51], [71.5, 76], [28.5, 76], [9, 51], [9, 0]].map(([x, y]) => [x, y, ZE]);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.86);
  fit(C, [[-8, -7, -4], [108, 92, -4], [108, -7, -4], [-8, 92, -4], [-8, -7, 91], [108, -7, 91]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const Q = (p) => P(p[0], p[1], p[2]);
  const line = (d, cls) => mk("path", { d, class: cls }, g);
  const soft = (pts, r) => poly(fillet(pts, pts.map(() => r), 3));
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };

  box(-8, -7, 108, 92, -4, 0, 3, 1.4);
  // the house wall, with two sash windows over the roof
  box(-4, -7, 104, 0, 0, 91, 1.4, 1.1);
  for (const x of [10, 68]) {
    line(soft([P(x, 0, 64), P(x + 22, 0, 64), P(x + 22, 0, 85), P(x, 0, 85)], 1.6), "");
    line(seg(P(x, 0, 74.5), P(x + 22, 0, 74.5)) + seg(P(x + 11, 0, 64), P(x + 11, 0, 85)), "nf lo");
    line(seg(P(x - 2, 0, 62), P(x + 24, 0, 62)), "nf");
  }
  box(34, 74, 66, 84, 0, 3, 1.2, 0.8);

  // the glazed walls: one shell, its corner posts, the dwarf wall, the glazing bars
  const on = (a, t, z) => P(lerp(FOOT[a][0], FOOT[a + 1][0], t), lerp(FOOT[a][1], FOOT[a + 1][1], t), z);
  line(soft(hull(FOOT.flatMap(([x, y]) => [P(x, y, 0), P(x, y, ZE)])), 1.6), "sil");
  let bars = open([on(0, 0, ZD), on(0, 1, ZD), on(1, 1, ZD)]) + open([on(0, 0, 31), on(0, 1, 31), on(1, 1, 31)]);
  for (const t of [0.25, 0.5, 0.75]) bars += seg(on(0, t, ZD), on(0, t, ZE));
  line(bars + seg(on(1, 0.5, ZD), on(1, 0.5, ZE)), "nf lo");
  line(seg(on(1, 0, 0), on(1, 0, ZE)) + seg(on(2, 0, 0), on(2, 0, ZE)), "nf");
  // the double doors on the front, over the step
  line(soft([P(66, 73, 3), P(66, 73, 36), P(34, 73, 36), P(34, 73, 3)], 1.5), "");
  const leaves = [[34, 1], [66, -1]].map(([x, way]) => ({ x, way, sil: line("", ""), pane: line("", "nf lo"), knob: line("", "nf") }));
  function drawDoors(t) {
    const c = Math.cos(t), s = Math.sin(t);
    for (const f of leaves) {
      const at = (l, z) => P(f.x + f.way * l * c, 73 + l * s, z), pane = (a, b, z0, z1, r) => soft([at(a, z0), at(b, z0), at(b, z1), at(a, z1)], r);
      f.sil.setAttribute("d", pane(0, 15.8, 3.4, 36, 1.2));
      f.pane.setAttribute("d", pane(2.8, 12.6, 7, 33, 1));
      f.knob.setAttribute("d", seg(at(14.2, 17), at(14.2, 21)));
    }
  }

  // the roof: a hipped shell with its ridge and hips
  const A = [50, 0, ZR], K = [50, 50, ZR];
  line(soft(hull(EAVE.concat(EAVE.map((p) => [p[0], p[1], ZE - 2.4]), [A, K]).map(Q)), 1.6), "sil");
  line(open(EAVE.slice(0, 4).map(Q)) + EAVE.slice(1, 4).map((e) => seg(Q(e), Q(K))).join("") + seg(Q(A), Q(K)), "nf");

  const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), yAt = (k) => 1 + (k * 49.5) / 3;
  const panes = [0, 1, 2].map((k) => [[91, yAt(k), ZE], [91, yAt(k + 1), ZE], [50, yAt(k + 1), ZR], [50, yAt(k), ZR], 0.1, 0.9, 0.08])
    .concat([1, 2].map((k) => [EAVE[k], EAVE[k + 1], K, K, 0.34, 0.93, 0.12]));
  const vents = panes.map(([a, b, c, d, t0, t1, w], k) => {
    const at = (s, t) => mix(mix(d, c, s), mix(a, b, s), t);
    const top = [at(w, t0), at(1 - w, t0)], low = [at(w, t1), at(1 - w, t1)];
    const h = top[1].map((v, i) => v - top[0][i]), hl = Math.hypot(...h);
    line(soft([...top, low[1], low[0]].map(Q), 1.2), "lo");
    return { k, top, low, u: h.map((v) => v / hl), mid: Q(mix(mix(...top, 0.5), mix(...low, 0.5), 0.5)), s: tween(REST[k]), last: NaN };
  });
  for (const v of vents) { v.stay = line("", "nf lo"); v.el = solid(g); }
  const ball = P(50, 50, ZR + 2.4);
  line(poly(circ(4.2, 20).map((q) => [ball[0] + q.u, ball[1] + q.v])), "sil");

  /** p swung up by deg about the hinge through o along u */
  function swing(p, o, u, deg) {
    const c = Math.cos(rad(deg)), s = Math.sin(rad(deg)), d = p.map((q, i) => q - o[i]);
    const al = d.reduce((m, q, i) => m + q * u[i], 0), e = d.map((q, i) => q - al * u[i]);
    let n = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
    if (n[2] < 0) n = n.map((q) => -q);
    return o.map((q, i) => q + al * u[i] + e[i] * c + n[i] * s);
  }
  function draw(v, deg) {
    const lo = v.low.map((p, i) => swing(p, v.top[i], v.u, deg)), q = [v.top[0], v.top[1], lo[1], lo[0]];
    const mid = mix(mix(q[0], q[1], 0.5), mix(q[2], q[3], 0.5), 0.5);
    put(v.el, { sil: soft(q.map(Q), 1.6), crease: soft(q.map((p) => Q(mix(p, mid, 0.17))), 1) });
    v.stay.setAttribute("d", seg(Q(v.low[0]), Q(lo[0])) + seg(Q(v.low[1]), Q(lo[1])));
  }

  const doors = tween(0.3);
  let doorWas = NaN;
  const B = register(stage, (_dt, now) => {
    const t = tval(doors, now);
    let moving = !tdone(doors, now);
    if (t !== doorWas) { drawDoors(t); doorWas = t; }
    for (const v of vents) {
      const s = tval(v.s, now);
      if (s !== v.last) { draw(v, s); v.last = s; }
      if (!tdone(v.s, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    let best = -1, bd = 70;
    for (const v of vents) { const d = Math.hypot(v.mid[0] - sx, (v.mid[1] - sy) * 0.6); if (d < bd) { bd = d; best = v.k; } }
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    vents.forEach((v, k) => {
      tset(v.s, a < 0 ? REST[k] : OPEN[Math.abs(k - a)], now, from < 0 ? 0 : Math.abs(k - from) * stag);
      v.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    tset(doors, a < 0 ? 0.3 : 1.35, now, from < 0 ? 0 : (4 - from) * stag);
    read.textContent = a < 0 ? "rest" : `${OPEN[0]}°`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "conservatory",
  means: "A conservatory with a three-sided glass end: the roof vent under the pointer swings up, the others follow, and the doors open.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[270, 146], [248, 158], [166, 180], null],
  mount,
});

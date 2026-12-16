/**
 * Car assembly line: three car bodies ride a conveyor, each with a robot arm
 * standing behind it. The arm nearest the pointer folds down over its car and
 * works along the roof; the others reach less the further they stand. At rest
 * the arms hold three different poses, the middle one at work, bright. The
 * slider is how far the reach spreads along the line.
 *
 * The pattern: falloff along a row, with a two-link arm solved from its tool.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, run, spring,
  stepS, disposer, mk, pointer, put, register, solid,
} = HL;

/** The scene's kit: rounded, opaque solids and panels, projected by one camera. */
function kit(C, S) {
  const P = proj(C), front = facing(C);
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const boxD = (x0, y0, x1, y1, z0, z1, r = 1.5) => { const m = Math.min(x1 - x0, y1 - y0), [a, b] = rings(x0, y0, x1, y1, Math.min(r, m / 2), Math.min(1, m * 0.3)); return prism(P, front, a, b, z0, z1); };
  const box = (to, ...v) => { const s = solid(to); put(s, boxD(...v)); return s; };
  const taper = (to, foot, top, inner, z0, z1) => { const s = solid(to); put(s, { sil: poly(hull(ringAt(P, foot, z0).concat(ringAt(P, top, z1)))), crease: open(ringAt(P, run(inner, front), z1)) }); return s; };
  const cone = (to, x, y, R0, R1, z0, z1) => taper(to, at(circ(R0, 48), x, y), at(circ(R1, 48), x, y), at(circ(Math.max(R1 - 1.2, R1 * 0.6), 48), x, y), z0, z1);
  const line = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, to);
  const ball = (p, r) => { const [a, b] = P(...p); return Array.from({ length: 16 }, (_, i) => [a + r * S * Math.cos(i * Math.PI / 8), b + r * S * Math.sin(i * Math.PI / 8)]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  return { P, box, taper, cone, line, bar };
}

const S = 1.82, CARS = [-54, 0, 54], AY = -26, SH = 20, L1 = 34, L2 = 34;
const REST = [[0.35, -6], [1, 4], [0.05, 8]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let spread = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-86, 36, -5], [86, -42, -5], [86, 36, -5], [-86, -42, -5], [-54, -20, 84]], 200, 166);
  const { P, box, taper, cone, line, bar } = kit(C, S);
  const g = mk("g", {}, svg);
  box(g, -86, -42, 86, 36, -5, 0, 5);
  // pedestals and turrets, behind the line
  for (const x of CARS) { box(g, x - 12, AY - 12, x + 12, AY + 12, 0, 4, 3); cone(g, x, AY, 9.5, 8, 4, 15); }
  // the conveyor with its rollers
  box(g, -82, -4, 82, 27, 0, 8, 3);
  const disc = (y, x, z, r, cls) => mk("path", { class: cls, d: poly(circ(r, 28).map((q) => P(x + q.u, y, z + q.v))) }, g);
  for (let x = -75; x < 80; x += 10) disc(27, x, 4, 2, "nf lo");
  // the cars
  for (const x of CARS) {
    box(g, x - 22, 1, x + 22, 23, 11, 21, 5);
    const foot = rrect(x - 18, 2.5, x + 11, 21.5, 4, 6), top = rrect(x - 13, 5, x + 4, 19, 4, 6);
    taper(g, foot, top, rrect(x - 12, 6, x + 3, 18, 3, 6), 21, 31);
    // side glass, split by the pillar, and the windscreen
    const glass = (a, b, c, d) => mk("path", { class: "nf lo", d: poly([[a, 21, 22.5], [b, 21, 22.5], [c, 19.3, 29], [d, 19.3, 29]].map((q) => P(...q))) }, g);
    glass(x - 14, x - 5, x - 5, x - 11); glass(x - 3, x + 8, x + 2.5, x - 3);
    line(g, [[x + 10, 5, 22], [x + 5, 6.5, 29.5], [x + 5, 17.5, 29.5], [x + 10, 19, 22], [x + 10, 5, 22]]);
    line(g, [[x - 4, 23, 12], [x - 4, 23, 20]]);
    for (const u of [-13, 13]) { disc(23, x + u, 13, 5.4, ""); disc(23, x + u, 13, 2.4, "nf lo"); }
  }
  // the arms
  const arms = CARS.map((x, i) => {
    const a = mk("g", {}, g), p = () => mk("path", { class: "sil" }, a);
    const up = p(), fore = p(), elbow = mk("path", {}, a), shoulder = mk("path", {}, a), tool = p(), head = p();
    return { x, parts: [up, fore, tool, head], up, fore, elbow, shoulder, tool, head, u: spring(REST[i][0]), s: spring(REST[i][1]), last: "" };
  });
  const bend = (u) => {
    const d = lerp(15, 37, u), z = lerp(72, 43, u), dz = z - SH, r = Math.min(Math.hypot(d, dz), L1 + L2 - 0.5);
    return { d, z, t: Math.atan2(dz, d) + Math.acos(clamp((r * r + L1 * L1 - L2 * L2) / (2 * r * L1), -1, 1)), fold: Math.acos(clamp((L1 * L1 + L2 * L2 - r * r) / (2 * L1 * L2), -1, 1)) };
  };
  function draw(a) {
    const key = a.u.x.toFixed(3) + "," + a.s.x.toFixed(2);
    if (key === a.last) return;
    a.last = key;
    const { d, z, t } = bend(a.u.x), l = Math.hypot(a.s.x, 37), cx = a.s.x / l, cy = 37 / l;
    const to = (r, h) => [a.x + r * cx, AY + r * cy, h], s0 = to(0, SH), e = to(L1 * Math.cos(t), SH + L1 * Math.sin(t)), w = to(d, z);
    a.up.setAttribute("d", bar([s0, e], 4.2));
    a.fore.setAttribute("d", bar([e, w], 3.2));
    a.elbow.setAttribute("d", bar([e], 2.4));
    a.shoulder.setAttribute("d", bar([s0], 5.4));
    a.tool.setAttribute("d", bar([w, to(d, z - 10)], 1.7));
    a.head.setAttribute("d", bar([to(d - 3.5, z - 8), to(d + 3.5, z - 8)], 2.2));
  }
  const B = register(stage, (dt) => arms.reduce((m, a) => { const p = stepS(a.u, dt), q = stepS(a.s, dt); draw(a); return p || q || m; }, false));
  bag.add(B.unregister);
  const light = (k) => arms.forEach((a, i) => a.parts.forEach((p) => p.classList.toggle("hi", i === k)));
  function leave() { arms.forEach((a, i) => { a.u.t = REST[i][0]; a.s.t = REST[i][1]; }); light(1); read.textContent = "rest"; B.wake(); }
  // the row is read along the cars' roof line, which never moves
  const O = P(0, 12, 26)[0], U = P(1, 12, 26)[0] - O;
  function move([px]) {
    const x = clamp((px - O) / U, -76, 76), k = x < -27 ? 0 : x > 27 ? 2 : 1;
    arms.forEach((a, i) => { a.u.t = i === k ? 1 : clamp(1 - Math.abs(x - a.x) / spread, 0, 0.8); a.s.t = clamp(x - a.x, -16, 16); });
    light(k);
    read.textContent = Math.round(bend(arms[k].u.t).fold * 180 / Math.PI + arms[k].s.t) + "°";
    B.wake();
  }
  arms.forEach(draw); leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { spread = v; }, destroy: bag.dispose };
}

hairline({
  name: "carassembly",
  means: "A car assembly line: the robot arm nearest the pointer folds down over its car body, and its neighbours reach less.",
  rules: [1, 3, 5, 8],
  range: [40, 76, 130],
  tour: [[100, 150], [200, 190], [300, 230], null],
  mount,
});

/**
 * Restaurant plan: an open-top dining room cut low, with a bar and its stools
 * along the far wall, a door on its swing, and five round tables. The pointer
 * seats a party: the stools of the table under it slide out from under the
 * top, and the tables round it follow by distance. At rest one table is nearly
 * pulled out and bright. The slider is the reach, in world units.
 *
 * The pattern: a continuous field (terrain) over five tables; the hit is on
 * the plane of the table tops, which never moves.
 */
const {
  Cam, circ, facing, fillet, fit, open, poly, prism, proj, r2, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 134, D = 110, T = 4, HF = 25, HN = 6, DOOR = [14, 34];
const TABLES = [
  { x: 30, y: 52, r: 10, n: 4, a: 45, rest: 0.05 },
  { x: 72, y: 52, r: 10, n: 4, a: 45, rest: 0 },
  { x: 113, y: 45, r: 7.5, n: 2, a: 90, rest: 0.12 },
  { x: 52, y: 87, r: 7.5, n: 3, a: 20, rest: 0.16 },
  { x: 98, y: 78, r: 12, n: 6, a: 30, rest: 0.9 },
];
const FAV = 4, TUCK = 3.5, OUT = 14;
const falloff = (u) => (u <= 0.3 ? 1 : u <= 1 ? 0.7 * (1 - (u - 0.3) / 0.7) ** 1.2 : 0);
/** A solid on any footprint, concave or not: its outline, and the near top edge as the one crease. */
const extrude = (P, pts, z0, z1) => {
  let a = 0, b = 0;
  const sx = pts.map((p) => p[0] - p[1]), n = pts.length;
  sx.forEach((v, i) => { if (v > sx[a]) a = i; if (v < sx[b]) b = i; });
  const walk = (i, j) => { const o = [pts[i]]; while (i !== j) { i = (i + 1) % n; o.push(pts[i]); } return o; };
  const depth = (w) => Math.max(...w.map((p) => p[0] + p[1]));
  let near = walk(a, b), far = walk(b, a);
  if (depth(far) > depth(near)) [near, far] = [far.reverse(), near.reverse()];
  const at = (w, z) => w.map((p) => P(p[0], p[1], z));
  return { sil: poly(at(near, z0).concat(at(far, z1))), crease: open(at(near, z1)) };
};
const round = (pts, r) => fillet(pts, pts.map(() => r), 4);
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.08);
  fit(C, [[0, 0, HF], [W, 0, HF], [0, D, HF], [W, D, -5], [W, 0, -5], [0, D, -5]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (pts, r, z0, z1, parent = g) => { const s = solid(parent); put(s, extrude(P, round(pts, r), z0, z1)); return s; };
  const drum = (x, y, r, z0, z1, parent = g, b = 0.9) => { const s = solid(parent); put(s, prism(P, front, disc(x, y, r), r > 2 ? disc(x, y, r - b) : null, z0, z1)); return s; };
  const stool = (x, y, parent) => { drum(x, y, 1.1, 0, 7, parent); return drum(x, y, 4.2, 7, 9, parent); };

  // the floor, the two tall far walls with their windows, the door's swing
  block(rect(0, 0, W, D), 2, -5, 0);
  const wall = block([[0, 0], [W, 0], [W, T], [T, T], [T, D], [0, D]], 0.8, 0, HF);
  const pane = (a, b) => poly([a, [b[0], b[1], a[2]], b, [a[0], a[1], b[2]]].map((p) => P(...p)));
  let glass = "";
  for (const y of [34, 62, 88]) glass += pane([T, y - 10, 8], [T, y + 8, 20]) + seg(P(T, y - 1, 8), P(T, y - 1, 20));
  glass += pane([108, T, 8], [128, T, 20]) + seg(P(118, T, 8), P(118, T, 20));
  mk("path", { class: "nf lo", d: glass }, wall.g);
  const R = DOOR[1] - DOOR[0], arc = [];
  for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI / 2; arc.push(P(DOOR[0] + R * Math.cos(a), D - T - R * Math.sin(a), 0)); }
  mk("path", { class: "nf lo", d: open(arc) }, g);

  // the bar: a counter, its top, two taps, and stools along it
  block(rect(12, 13, 98, 22), 2, 0, 13);
  block(rect(10, 11, 100, 24), 3, 13, 15.5);
  for (const x of [44, 52]) { drum(x, 16, 1.5, 15.5, 22); drum(x, 16, 2.3, 22, 24); }
  for (const x of [30, 50, 72, 94]) stool(x, 30, g);

  // each table: far stools, the pedestal, near stools, then the top that covers them all
  const tables = TABLES.map((t, k) => ({ ...t, k, sp: spring(t.rest, { eps: 0.002 }), drawn: NaN, stools: [], hi: [] }));
  for (const t of [...tables].sort((p, q) => p.x + p.y - q.x - q.y)) {
    const grp = mk("g", {}, g);
    for (let i = 0; i < t.n; i++) { const a = (t.a + (i * 360) / t.n) * Math.PI / 180; t.stools.push({ c: Math.cos(a), s: Math.sin(a) }); }
    t.stools.sort((p, q) => p.c + p.s - q.c - q.s);
    let stood = false;
    const leg = () => { drum(t.x, t.y, t.r * 0.45, 0, 1.4, grp); drum(t.x, t.y, 1.6, 1.4, 12, grp); stood = true; };
    for (const s of t.stools) {
      if (!stood && s.c + s.s > 0) leg();
      s.g = mk("g", {}, grp);
      t.hi.push(stool(t.x + s.c * (t.r - TUCK), t.y + s.s * (t.r - TUCK), s.g));
    }
    if (!stood) leg();
    t.hi.push(drum(t.x, t.y, t.r, 12, 14, grp, 1.2));
  }

  // the near walls, cut low, and the door standing open
  block(rect(DOOR[0] - 1, D - T - R, DOOR[0] + 1, D - T), 0.5, 0, HN + 8);
  block(rect(T, D - T, DOOR[0], D), 0.8, 0, HN);
  block([[W - T, T], [W, T], [W, D], [DOOR[1], D], [DOOR[1], D - T], [W - T, D - T]], 0.8, 0, HN);

  const O = P(0, 0, 0);
  const B = register(stage, (dt) => {
    let m = false;
    for (const t of tables) {
      if (stepS(t.sp, dt)) m = true;
      const e = t.sp.x * OUT;
      if (e === t.drawn) continue;
      t.drawn = e;
      for (const s of t.stools) { const q = P(s.c * e, s.s * e, 0); s.g.setAttribute("transform", `translate(${r2(q[0] - O[0])} ${r2(q[1] - O[1])})`); }
    }
    return m;
  });
  bag.add(B.unregister);

  let over = null, reach = value;
  function retarget() {
    const far = (t) => Math.hypot(over[0] - t.x, over[1] - t.y);
    const near = over && tables.reduce((p, q) => (far(q) < far(p) ? q : p));
    for (const t of tables) {
      t.sp.t = !over ? t.rest : t === near ? 1 : falloff(far(t) / reach);
      for (const s of t.hi) s.sil.classList.toggle("hi", over ? t === near : t.k === FAV);
    }
    read.textContent = near ? near.n + " seats" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], 12); over = q[0] > -8 && q[0] < W + 14 && q[1] > -8 && q[1] < D + 14 ? q : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "restaurantplan",
  means: "An open-top restaurant plan: stools slide out round the table under the pointer, and the tables near it follow.",
  rules: [1, 3, 5, 6],
  range: [40, 90, 140],
  tour: [[212, 164], [131, 175], [282, 189], null],
  mount,
});

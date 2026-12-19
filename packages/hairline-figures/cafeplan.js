/**
 * Cafe floor plan: an open-top cafe with an L-shaped bar and its espresso machine,
 * a sofa nook, two round tables, and a terrace with parasols. The chairs of the
 * table under the pointer slide out, its parasol rises, and the others follow. At
 * rest one terrace table is pulled out and bright. The slider is the reach.
 * 
 * The pattern: a continuous field over four tables, one spring each; the hit is on
 * the plane of the table tops, which never moves.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, r2, rings, ringAt, rrect, seg, unproj,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;


const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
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
/** The plan's builders: boxes, drums, low walls, round bars, balls, and marks on a wall or a top. */
function kit(C, S) {
  const P = proj(C), front = facing(C), line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => {
    const s = solid(p), m = Math.min(x1 - x0, y1 - y0), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, m * 0.3));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const drum = (p, x, y, r, z0, z1, b = 0.8) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), r > 2 ? disc(x, y, r - b) : null, z0, z1)); return s; };
  const wall = (p, pts, z1, z0 = 0) => { const s = solid(p); put(s, extrude(P, fillet(pts, pts.map(() => 0.6), 3), z0, z1)); return s; };
  const rect = (p, x0, y0, x1, y1, z1) => wall(p, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z1);
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 24).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const bar = (p, a, b, r, cls = "sil") => line(p, poly(hull(ball(a, r).concat(ball(b, r)))), cls);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 5).map((q) => P(q.u, q.v, z)));
  return { P, front, line, box, drum, wall, rect, bar, fy, fx, top };
}
const W = 146, D = 106, T = 3, IN = 94, HO = 27, HN = 4, S = 1.78, FAV = 3, TUCK = 1.5, OUT = 11, RISE = 11;
const TABLES = [
  { x: 55, y: 53, r: 9, n: 2, a: 0, rest: 0.1 },
  { x: 67, y: 80, r: 9, n: 4, a: 45, rest: 0.2 },
  { x: 121, y: 28, r: 9, n: 3, a: 40, rest: 0.15, sun: 1 },
  { x: 121, y: 76, r: 9, n: 4, a: 25, rest: 0.9, sun: 1 },
];
const falloff = (u) => (u <= 0.3 ? 1 : u <= 1 ? 0.75 * (1 - (u - 0.3) / 0.7) ** 1.2 : 0);

function mount({ stage, svg, read }, value) {
  const bag = disposer(), C = Cam(45, 0.5, S);
  fit(C, [[0, 0, HO], [0, D, -5], [W, 0, -5], [W, D, -5]], 200, 166);
  const { P, front, line, box, drum, wall, rect, bar, fy, fx, top } = kit(C, S), g = mk("g", {}, svg);
  const turn = (ring, a, cx, cy) => {
    const c = Math.cos(a), s = Math.sin(a);
    return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
  };
  // the slab, the terrace's boards, and the two tall walls of the room
  box(g, 0, 0, W, D, -5, 0, 2.5, 1.4);
  for (let x = IN + 6; x < W - 3; x += 7) line(g, seg(P(x, 3, 0), P(x, D - 3, 0)));
  wall(g, [[0, 0], [IN, 0], [IN, T], [T, T], [T, D], [0, D]], HO);
  line(g, seg(P(T, T, 0), P(T, T, HO - 0.6)));
  line(g, fx(T, 62, 9, 98, 22) + seg(P(T, 80, 9), P(T, 80, 22)));
  // the menu boards, then the L-shaped bar: machine, cups and a cake dome on it
  for (const x of [34, 54, 74]) line(g, fy(T, x, 14, x + 15, 24) + seg(P(x + 3, T, 21), P(x + 11, T, 21)) + seg(P(x + 3, T, 18), P(x + 9, T, 18)));
  wall(g, [[16, 16], [86, 16], [86, 26], [26, 26], [26, 50], [16, 50]], 12);
  wall(g, [[14.5, 14.5], [87.5, 14.5], [87.5, 27.5], [27.5, 27.5], [27.5, 51.5], [14.5, 51.5]], 14, 12);
  for (let x = 34; x < 84; x += 8) line(g, seg(P(x, 26, 1), P(x, 26, 11)));
  for (let y = 33; y < 48; y += 7) line(g, seg(P(26, y, 1), P(26, y, 11)));
  box(g, 38, 16, 58, 25, 14, 16, 1); box(g, 38, 16, 58, 20, 16, 21, 0.8);
  for (const x of [43.5, 52.5]) drum(g, x, 22.6, 1.4, 16, 18.4);
  box(g, 37, 15.5, 59, 24, 21, 25.5, 1.4);
  drum(g, 74, 21, 5.5, 14, 15.2);
  line(g, poly(hull(ringAt(P, disc(74, 21, 4.6), 15.2).concat(ringAt(P, disc(74, 21, 4.2), 18), ringAt(P, disc(74, 21, 2.4), 20.4)))), "sil");
  bar(g, [74, 21, 21.2], [74, 21, 21.2], 0.8);
  for (const y of [35, 42]) drum(g, 21, y, 2, 14, 17);
  // the sofa nook under the window: an L of cushions and a low table
  box(g, 5, 62, 10, 99, 0, 11, 1.8);
  box(g, 5, 59, 22, 64, 0, 9, 1.8);
  for (const y of [64.5, 81.5]) box(g, 10, y, 22, y + 16.5, 0, 5.5, 1.6);
  box(g, 5, 98.5, 22, 102, 0, 9, 1.6);
  drum(g, 33, 81, 1.6, 0, 5); drum(g, 33, 81, 6.5, 5, 6.4);

  // each table: far chairs, the pedestal, near chairs, the top, and out on the terrace a parasol
  const SEAT = rings(-3.6, -3.6, 3.6, 3.6, 1.2, 0.7), BACK = rings(2.6, -3.6, 3.9, 3.6, 0.5, 0.35);
  const chair = (p, t, a) => {
    const x = t.x + Math.cos(a) * (t.r + TUCK), y = t.y + Math.sin(a) * (t.r + TUCK), s = solid(p), b = solid(p);
    for (const [u, v] of [[-3, 3], [3, -3], [3, 3]]) { const [q] = turn([{ u, v, nu: 0, nv: 0 }], a, x, y); s.g.before(bar(p, [q.u, q.v, 0.4], [q.u, q.v, 6], 0.35)); }
    put(s, prism(P, front, turn(SEAT[0], a, x, y), turn(SEAT[1], a, x, y), 6, 7.6));
    put(b, prism(P, front, turn(BACK[0], a, x, y), turn(BACK[1], a, x, y), 7.6, 14));
    if (Math.cos(a) + Math.sin(a) < 0) s.g.before(b.g);
    return [s, b];
  };
  const build = (t, k) => {
    const grp = mk("g", {}, g);
    Object.assign(t, { sp: spring(t.rest, { eps: 0.002 }), last: NaN, hi: [], chairs: [] });
    const list = Array.from({ length: t.n }, (_, i) => (t.a + i * 360 / t.n) * Math.PI / 180).sort((p, q) => Math.cos(p) + Math.sin(p) - Math.cos(q) - Math.sin(q));
    const far = list.filter((a) => Math.cos(a) + Math.sin(a) < 0.2), near = list.filter((a) => !far.includes(a));
    const seat = (a) => { const c = { g: mk("g", {}, grp), a }; t.hi.push(...chair(c.g, t, a)); t.chairs.push(c); };
    far.forEach(seat);
    drum(grp, t.x, t.y, 4, 0, 1.2); drum(grp, t.x, t.y, 1.3, 1.2, 10);
    t.hi.push(drum(grp, t.x, t.y, t.r, 10, 11.8, 1.1));
    if (!t.sun) drum(grp, t.x - 2, t.y + 1, 1.8, 11.8, 14.4);
    near.forEach(seat);
    if (t.sun) {
      bar(grp, [t.x, t.y, 12], [t.x, t.y, 24], 0.8);
      const sh = t.shade = mk("g", {}, grp);
      const R = 15, rim = rrect(-R, -R, R, R, 3, 4).map((q) => P(t.x + q.u, t.y + q.v, 23)), tip = P(t.x, t.y, 32);
      line(sh, poly(hull(rim.concat([tip, [tip[0] - 1, tip[1] + 0.6], [tip[0] + 1, tip[1] + 0.6]]))), "sil");
      line(sh, [[R - 1, R - 1], [R - 1, 1 - R], [1 - R, R - 1]].map(([u, v]) => seg(tip, P(t.x + u, t.y + v, 23.3))).join(""));
      bar(sh, [t.x, t.y, 32.6], [t.x, t.y, 32.6], 0.9);
    }
  };
  const tables = TABLES.map((t) => ({ ...t }));
  build(tables[0]); build(tables[1]);
  // the room's low near walls with the way out, then the terrace and its planters
  rect(g, T, D - T, IN, D, HN);
  rect(g, IN - T, T, IN, 34, HN);
  rect(g, IN - T, 58, IN, D, HN);
  build(tables[2]); build(tables[3]);
  for (const [a, b] of [[3, 33], [38, 68], [73, 103]]) {
    box(g, W - 7, a, W - 2, b, 0, 5, 1.2);
    for (let y = a + 4; y < b - 2; y += 5.6) bar(g, [W - 4.5, y, 7], [W - 4.5, y, 7], 2.9);
  }

  const O = P(0, 0, 0);
  const B = register(stage, (dt) => {
    let m = false;
    for (const t of tables) {
      if (stepS(t.sp, dt)) m = true;
      const e = t.sp.x * OUT;
      if (e === t.last) continue;
      t.last = e;
      if (t.shade) t.shade.setAttribute("transform", `translate(0 ${r2(P(0, 0, t.sp.x * RISE)[1] - O[1])})`);
      for (const c of t.chairs) { const q = P(Math.cos(c.a) * e, Math.sin(c.a) * e, 0); c.g.setAttribute("transform", `translate(${r2(q[0] - O[0])} ${r2(q[1] - O[1])})`); }
    }
    return m;
  });
  bag.add(B.unregister);

  let over = null, reach = value;
  function retarget() {
    const far = (t) => Math.hypot(over[0] - t.x, over[1] - t.y), near = over && tables.reduce((p, q) => (far(q) < far(p) ? q : p));
    tables.forEach((t, k) => {
      t.sp.t = !over ? t.rest : t === near ? 1 : falloff(far(t) / reach);
      for (const s of t.hi) s.sil.classList.toggle("hi", over ? t === near : k === FAV);
    });
    read.textContent = near ? near.n + " seats" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], 10); over = q[0] > -8 && q[0] < W + 14 && q[1] > -8 && q[1] < D + 14 ? q : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "cafeplan",
  means: "An open-top cafe plan with a bar, a sofa nook and a terrace: chairs slide out at the table under the pointer, and parasols rise.",
  rules: [1, 3, 5, 6],
  range: [50, 115, 160],
  tour: [[153, 185], [291, 182], [175, 110], null],
  mount,
});

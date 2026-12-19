/**
 * Event seating plan: an open-top hall with a stage and its curtain, a chequered
 * dance floor and seven round tables laid for guests. The table under the pointer
 * lifts with its chairs, and the others rise after it like a wave. At rest one table
 * stands proud, bright. The slider is how far a table lifts.
 * 
 * The pattern: a continuous field (terrain) over seven tables, one spring each; the
 * hit is on the floor, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, r2, rings, ringAt, rrect, seg,
  unproj, spring, stepS, disposer, mk, pointer, put, register, solid,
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
const W = 146, D = 114, T = 3, H = 30, S = 1.7, FAV = 5, R = 9, SEAT = 13;
const TABLES = [[50, 21, 6], [86, 21, 8], [122, 21, 6], [122, 57, 8], [122, 93, 6], [86, 93, 8], [50, 93, 6]], REST = [1, 3, 0, 2, 4, 13, 2];

function mount({ stage, svg, read }, value) {
  const bag = disposer(), C = Cam(45, 0.5, S);
  fit(C, [[0, 0, H], [0, D, -5], [W, 0, -5], [W, D, -5]], 200, 166);
  const { P, line, box, drum, rect, wall, bar, fy, fx, top } = kit(C, S), g = mk("g", {}, svg);
  box(g, 0, 0, W, D, -5, 0, 2.5, 1.4);
  wall(g, [[0, 0], [W, 0], [W, T], [T, T], [T, D], [0, D]], H);
  line(g, seg(P(T, T, 0), P(T, T, H - 0.6)));
  // tall arched windows along the hall, a string of lights over them
  for (const x of [22, 48, 74, 100, 126]) {
    const a = Array.from({ length: 13 }, (_, i) => { const t = i / 12 * Math.PI; return P(x + 6 * Math.cos(t), T, 17 + 6 * Math.sin(t)); });
    line(g, poly([P(x + 6, T, 5), ...a, P(x - 6, T, 5)]));
    line(g, seg(P(x, T, 5), P(x, T, 23)) + seg(P(x - 6, T, 14), P(x + 6, T, 14)));
  }
  // the stage: a curtain in folds behind it, two steps, the top table with its cloth, and two speakers
  const fold = (y0, y1, n) => { for (let i = 0; i < n; i++) { const a = y0 + (y1 - y0) * i / n, b = y0 + (y1 - y0) * (i + 1) / n; box(g, T, a, T + 2.4, b, 6, 28, 1.2, 0.5); } };
  box(g, T, 32, 27, 84, 0, 6, 1.6, 1.2);
  fold(34, 82, 12);
  box(g, 27, 50, 31, 66, 0, 3, 0.8);
  for (const y of [51, 63]) { drum(g, 10, y, 2.6, 6, 10); box(g, 7, y - 2.6, 8.2, y + 2.6, 10, 17, 0.5); }
  box(g, 13, 43, 21, 73, 6, 12.6, 1.2);
  line(g, open(Array.from({ length: 25 }, (_, i) => P(21, 44 + i * 28 / 24, 11.6 - 3 * Math.abs(Math.sin(i / 24 * Math.PI * 3))))));
  for (const y of [49, 58, 67]) bar(g, [17, y, 14], [17, y, 14], y === 58 ? 2.2 : 1.5);
  // the dance floor
  box(g, 40, 38, 100, 78, 0, 1, 1.2, 1.2);
  const n = 6, m = 4, sq = 10;
  let chk = "";
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if ((i + j) % 2) chk += top(1, 40 + i * sq + 0.9, 38 + j * sq + 0.9, 40 + (i + 1) * sq - 0.9, 38 + (j + 1) * sq - 0.9, 0.4);
  line(g, chk);

  // each table on its round carpet: far stools, the cloth, the flowers, near stools
  const sets = TABLES.map(([x, y, k], i) => {
    const drop = line(g, "", "nf dash"), grp = mk("g", {}, g), hi = [drum(grp, x, y, SEAT + 3.4, 0, 1.2, 1.1)];
    const ang = Array.from({ length: k }, (_, j) => (j + 0.5) / k * 2 * Math.PI).sort((p, q) => Math.cos(p) + Math.sin(p) - Math.cos(q) - Math.sin(q));
    const chair = (a) => drum(grp, x + SEAT * Math.cos(a), y + SEAT * Math.sin(a), 2.5, 1.2, 5.6, 0.6);
    ang.filter((a) => Math.cos(a) + Math.sin(a) < 0).forEach(chair);
    const c = line(grp, poly(hull(ringAt(P, disc(x, y, R + 0.5), 1.2).concat(ringAt(P, disc(x, y, R), 9)))), "sil");
    for (const a of ang) line(grp, poly(ringAt(P, disc(x + 6.3 * Math.cos(a), y + 6.3 * Math.sin(a), 1.9, 16), 9)));
    drum(grp, x, y, 1, 9, 11.4);
    for (const [u, v] of [[-1.2, 0.2], [0.5, -1.2], [0.7, 0.8]]) bar(grp, [x + u, y + v, 12.6], [x + u, y + v, 12.6], 1.3);
    ang.filter((a) => Math.cos(a) + Math.sin(a) >= 0).forEach(chair);
    return { x, y, k, i, grp, drop, hi: [hi[0].sil, c], s: spring(REST[i], { eps: 0.01 }), last: NaN };
  });
  // paint by depth: a nearer table covers a farther one
  [...sets].sort((a, b) => a.x + a.y - b.x - b.y).forEach((t) => g.append(t.drop, t.grp));
  // the low near walls, with the way in
  rect(g, T, D - 2.5, 60, D, 3.5); rect(g, 82, D - 2.5, W, D, 3.5);
  rect(g, W - 2.5, T, W, D - 2.5, 3.5);

  const O = P(0, 0, 0);
  const B = register(stage, (dt) => {
    let mv = false;
    for (const t of sets) {
      if (stepS(t.s, dt)) mv = true;
      const z = t.s.x;
      if (z === t.last) continue;
      t.last = z;
      t.grp.setAttribute("transform", `translate(0 ${r2(P(0, 0, z)[1] - O[1])})`);
      t.drop.setAttribute("d", z < 0.5 ? "" : poly(ringAt(P, disc(t.x, t.y, SEAT + 3.4), 0)));
    }
    return mv;
  });
  bag.add(B.unregister);

  let over = null, up = value;
  function retarget() {
    const far = (t) => Math.hypot(over[0] - t.x, over[1] - t.y), near = over && sets.reduce((a, b) => (far(b) < far(a) ? b : a));
    for (const t of sets) {
      t.s.t = !over ? REST[t.i] : t === near ? up : up * 0.6 * clamp(1 - (far(t) - 24) / 80, 0, 1);
      for (const e of t.hi) e.classList.toggle("hi", over ? t === near : t.i === FAV);
    }
    read.textContent = near ? near.k + " guests" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], 3); over = q[0] > -8 && q[0] < W + 14 && q[1] > -8 && q[1] < D + 14 ? q : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { up = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "weddingseating",
  means: "An open-top wedding hall with stage and dance floor: the table under the pointer lifts, and the others follow like a wave.",
  rules: [1, 3, 5, 8],
  range: [8, 14, 19],
  tour: [[259, 166], [129, 188], [216, 145], null],
  mount,
});

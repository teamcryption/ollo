/**
 * Banquet seating plan: an eight-sided hall with a colonnade and strings of lamps
 * round its back, a long top table on its dais, six round tables and a round dance
 * floor in the middle. The table under the pointer turns with its chairs, which
 * also draw back; its neighbours turn less. At rest one table is turned, bright.
 * The slider is the reach.
 *
 * The pattern: a continuous field over a ring of tables, one spring each; the hit
 * is on the floor, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, r2, rings, ringAt, rrect, run, seg,
  unproj, spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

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
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
/** The plan's builders: boxes, drums, joined walls, bars, marks on a top or a wall, and the far-to-near order. */
function kit(C) {
  const P = proj(C), front = facing(C), S = C.S, line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => {
    const s = solid(p), m = Math.min(x1 - x0, y1 - y0), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, m * 0.3));
    put(s, prism(P, front, a, m > 2 ? i : null, z0, z1));
    return s;
  };
  const drum = (p, x, y, r, z0, z1, n = 28) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r, n), r > 2 ? disc(x, y, r - 0.8, n) : null, z0, z1)); return s; };
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 20).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const bar = (p, a, b, r, cls = "sil") => line(p, poly(hull(ball(a, r).concat(ball(b, r)))), cls);
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 4).map((q) => P(q.u, q.v, z)));
  const fy = (y, x0, z0, x1, z1, r = 0.6) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.6) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  return { P, front, line, disc, box, drum, bar, top, fy, fx };
}
const R = 90, RT = 60, TR = 9, NC = 6, FAV = 2, SPIN = 90, PULL = 4;
const falloff = (u) => (u <= 0.25 ? 1 : u <= 1 ? 0.7 * (1 - (u - 0.25) / 0.75) ** 1.3 : 0);

function mount({ stage, svg, read }, value) {
  const bag = disposer(), C = Cam(45, 0.5, 1.6);
  fit(C, [[-R, 0, 0], [R * 0.7, R * 0.7, -5], [R, 0, -5], [0, R, -5], [-R * 0.6, -R * 0.6, 36]], 200, 166);
  const { P, front, line, disc, box, drum, bar, top } = kit(C), g = mk("g", {}, svg);
  let reach = value;
  const oct = Array.from({ length: 8 }, (_, i) => { const a = (i * 45 + 22.5) * Math.PI / 180; return [R * Math.cos(a), R * Math.sin(a)]; });
  put(solid(g), extrude(P, fillet(oct, oct.map(() => 5), 4), -5, 0));
  // the colonnade round the back, with lamps strung between the columns
  const cols = [135, 165, 195, 225, 255, 285, 315].map((a) => [R * 0.86 * Math.cos(a * Math.PI / 180), R * 0.86 * Math.sin(a * Math.PI / 180)]);
  const colAt = (c) => { drum(g, c[0], c[1], 3, 0, 1.5); drum(g, c[0], c[1], 1.8, 1.5, 32); drum(g, c[0], c[1], 3, 32, 34); };
  // the dance floor: a round of parquet
  drum(g, 0, 0, 22, 0, 1, 56);
  let fl = poly(ringAt(P, disc(0, 0, 12, 40), 1));
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; fl += seg(P(12 * Math.cos(a), 12 * Math.sin(a), 1), P(20.6 * Math.cos(a), 20.6 * Math.sin(a), 1)); }
  // the top table on its dais, across the far corner, facing the floor
  const tt = { dep: -1.3 * RT, make: () => {
    const T = (ring, cx, cy) => turn(ring, Math.PI / 4).map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));
    const c = -RT * 0.74, dais = rings(-10, -34, 10, 34, 3, 1.2), tab = rings(-3.5, -24, 3.5, 24, 1.2, 0.8);
    put(solid(g), prism(P, front, T(dais[0], c, c), T(dais[1], c, c), 0, 3));
    for (let i = -2; i <= 2; i++) { const s = solid(g), r = rings(-8.5, i * 9 - 3.2, -2.5, i * 9 + 3.2, 1.2, 0.6); put(s, prism(P, front, T(r[0], c, c), T(r[1], c, c), 3, 15)); }
    put(solid(g), prism(P, front, T(tab[0], c, c), T(tab[1], c, c), 3, 12));
    for (const i of [-1, 0, 1]) { const a = Math.PI / 4, x = c + Math.cos(a) * 0 - Math.sin(a) * i * 14, y = c + Math.sin(a) * 0 + Math.cos(a) * i * 14; drum(g, x, y, 1.6, 12, 15); bar(g, [x, y, 17], [x, y, 17.5], 2.4); }
  } };
  // the round tables: a cloth to the floor, a centrepiece, six covered chairs
  const SEAT = rings(-3, -3.4, 3, 3.4, 1.2, 0.6), BACK = rings(2.2, -3.4, 3.6, 3.4, 0.6, 0.4);
  const tables = [];
  for (let k = 0; k < 6; k++) {
    const a = (225 + 51.4 * (k + 1)) * Math.PI / 180, x = RT * Math.cos(a), y = RT * Math.sin(a), rest = k === FAV ? 0.6 : 0.08 * ((k * 5) % 3);
    tables.push({ k, x, y, dep: x + y, sp: spring(rest, { eps: 0.002 }), rest, last: NaN });
  }
  const floor = { dep: 0, make: () => line(g, fl) };
  for (const it of [tt, floor, ...tables, ...cols.map((c) => ({ dep: c[0] + c[1] - 30, make: () => colAt(c) }))].sort((p, q) => p.dep - q.dep)) {
    if (it.make) { it.make(); continue; }
    it.el = mk("g", {}, g); it.back = mk("g", {}, it.el);
    it.cloth = drum(it.el, it.x, it.y, TR, 0, 9.5, 40);
    drum(it.el, it.x, it.y, 1.4, 9.5, 13); bar(it.el, [it.x, it.y, 15], [it.x, it.y, 15.5], 2.6);
    it.front = mk("g", {}, it.el);
    it.chairs = Array.from({ length: NC }, () => ({ s: null, b: null }));
  }
  let lamps = "", dots = [];
  for (let i = 0; i + 1 < cols.length; i++) {
    const [a, b] = [cols[i], cols[i + 1]], pts = [];
    for (let j = 0; j <= 8; j++) { const t = j / 8; pts.push(P(lerp(a[0], b[0], t), lerp(a[1], b[1], t), 31 - 7 * Math.sin(Math.PI * t))); }
    lamps += open(pts);
  }
  line(g, lamps);
  function draw(t) {
    const v = t.sp.x;
    if (Math.abs(v - t.last) < 1e-4) return;
    t.last = v;
    t.back.replaceChildren(); t.front.replaceChildren();
    const off = (t.k * 13 + v * SPIN) * Math.PI / 180, rr = TR + 3.2 + v * PULL;
    t.hi = [t.cloth];
    for (let i = 0; i < NC; i++) {
      const a = off + i * Math.PI * 2 / NC, cx = t.x + rr * Math.cos(a), cy = t.y + rr * Math.sin(a), farSide = Math.cos(a) + Math.sin(a) < 0;
      const to = farSide ? t.back : t.front, T = (ring) => turn(ring, a).map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));
      const s = solid(to), b = solid(to);
      put(s, prism(P, front, T(SEAT[0]), T(SEAT[1]), 0, 6)); put(b, prism(P, front, T(BACK[0]), T(BACK[1]), 0, 13));
      if (!farSide) s.g.before(b.g);
      t.hi.push(s);
    }
    paint(t);
  }
  let over = null, near = null;
  const paint = (t) => { for (const s of t.hi) s.sil.classList.toggle("hi", over ? t === near : t.k === FAV); };
  const B = register(stage, (dt) => { let m = false; for (const t of tables) { if (stepS(t.sp, dt)) m = true; draw(t); } return m; });
  bag.add(B.unregister);
  function retarget() {
    const far = (t) => Math.hypot(over[0] - t.x, over[1] - t.y);
    near = over && tables.reduce((p, q) => (far(q) < far(p) ? q : p));
    for (const t of tables) { t.sp.t = !over ? t.rest : t === near ? 1 : falloff(far(t) / reach); if (t.hi) paint(t); }
    read.textContent = near ? NC + " seats" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], 0), d = Math.hypot(q[0], q[1]); over = d > 22 && d < R + 12 ? q : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "weddingplan",
  means: "A banquet hall plan with a top table, round tables and a dance floor: the table under the pointer turns with its chairs.",
  rules: [1, 3, 5, 6],
  range: [40, 70, 110],
  tour: [[98, 188], [234, 233], [296, 177], null],
  mount,
});

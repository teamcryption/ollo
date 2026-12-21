/**
 * Bungalow floor plan: one storey with a hall down the middle, two rooms either
 * side and a porch on its posts. The hipped roof hangs over the plan in three
 * parts. The part over the rooms under the pointer floats highest and the others
 * follow. At rest the roof is one whole, its porch part bright. The slider is the
 * stagger.
 *
 * The pattern: one of a few in a row (tweens, staggered by distance); the hit is
 * on the floor, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, r2, rings, ringAt, rrect, seg,
  unproj, spring, stepS, tween, tset, tval, tdone, disposer, mk, pointer, put, register, solid,
} = HL;

// Straight-edged masonry: boxes [x0, y0, x1, y1, f] joined into one shell. Lines between joined boxes
// are left out, convex verticals too. zb and zt give the foot and the top, as functions of (x, y, f).
function shell(P, list, b, zb, zt) {
  const [x0, y0, x1, y1, f] = b, e = 0.05;
  const at = (x, y) => list.reduce((m, o) => (o !== b && x > o[0] && x < o[2] && y > o[1] && y < o[3] ? Math.max(m, o[4]) : m), 0);
  const T = (x, y) => P(x, y, zt(x, y, f)), B = (x, y) => P(x, y, zb(x, y, f));
  const line = (Q, ax, ay, bx, by) => Array.from({ length: 5 }, (_, i) => Q(lerp(ax, bx, i / 4), lerp(ay, by, i / 4)));
  let sil = "", lo = "";
  const side = (ax, ay, bx, by, nx, ny, front) => {
    const alongX = ay === by, lo0 = alongX ? ax : ay, hi0 = alongX ? bx : by, cuts = [lo0, hi0];
    for (const o of list) for (const c of alongX ? [o[0], o[2]] : [o[1], o[3]]) if (c > lo0 && c < hi0) cuts.push(c);
    cuts.sort((p, q) => p - q);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const p = cuts[i], q = cuts[i + 1]; if (q - p < 0.01) continue;
      const n = at(alongX ? (p + q) / 2 : ax + nx * e, alongX ? ay + ny * e : (p + q) / 2);
      const s = alongX ? [p, ay, q, ay] : [ax, p, ax, q];
      if (n < f) sil += open(line(T, ...s));
      if (front && n === 0) sil += open(line(B, ...s));
    }
  };
  side(x0, y0, x1, y0, 0, -1, false); side(x0, y0, x0, y1, -1, 0, false);
  side(x0, y1, x1, y1, 0, 1, true); side(x1, y0, x1, y1, 1, 0, true);
  for (const [x, y, flush, c] of [[x0, y1, Math.max(at(x0 - e, y1 - e), at(x0 + e, y1 + e)), at(x0 - e, y1 + e)], [x1, y0, Math.max(at(x1 - e, y0 - e), at(x1 + e, y0 + e)), at(x1 + e, y0 - e)]]) {
    const m = Math.max(flush, c); if (m < f) sil += seg(m ? P(x, y, zt(x, y, m)) : B(x, y), T(x, y));
    else if (c >= f) lo += seg(B(x, y), T(x, y));
  }
  const face = (ax, ay, bx, by) => poly(line(B, ax, ay, bx, by).concat(line(T, bx, by, ax, ay)));
  const top = poly(line(T, x0, y0, x1, y0).concat(line(T, x1, y0, x1, y1), line(T, x1, y1, x0, y1), line(T, x0, y1, x0, y0)));
  return { skin: [face(x0, y1, x1, y1), face(x1, y1, x1, y0), top], sil, lo };
}
/** Paint order for footprints [x0, y0, x1, y1]: one goes before another that stands nearer on x or on y. */
function order(items) {
  const first = (a, b) => a[2] <= b[0] + 0.01 || a[3] <= b[1] + 0.01, left = items.slice(), out = [];
  while (left.length) {
    const i = left.findIndex((a) => left.every((o) => o === a || !first(o.b, a.b) || first(a.b, o.b)));
    out.push(left.splice(Math.max(i, 0), 1)[0]);
  }
  return out;
}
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
const W = 124, D = 84, T = 2.5, HI = 12, H = 21, M = D / 2, REST = 30, TOP = 62;
const WALLS = [
  [0, 0, W, T, 1], [0, T, T, D - T, 1], [W - T, T, W, 12, 0.6], [W - T, 12, W, 32, 0.25], [W - T, 32, W, D - T, 0.6],
  [0, D - T, 12, D, 0.6], [12, D - T, 40, D, 0.25], [40, D - T, 55, D, 0.6], [69, D - T, 86, D, 0.6], [86, D - T, 110, D, 0.25], [110, D - T, W, D, 0.6],
  [51, T, 53.5, 14, 0.8], [51, 25, 53.5, 52, 0.8], [51, 66, 53.5, D - T, 0.6], [70.5, T, 73, 14, 0.8], [70.5, 25, 73, 52, 0.8], [70.5, 64, 73, D - T, 0.6],
  [T, 40, 51, 42.5, 0.8], [73, 40, W - T, 42.5, 0.8],
];
const PARTS = [[-5, 50], [50, 74], [74, W + 5]], FAV = 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer(), C = Cam(45, 0.5, 1.72);
  fit(C, [[-9, D + 20, -5], [W + 9, -9, -5], [W + 9, D + 20, -5], [22, M, HI + H + TOP]], 200, 166);
  const { P, front, line, box, drum, bar, top, fy } = kit(C), g = mk("g", {}, svg);
  let stag = value;
  box(g, -9, -9, W + 9, D + 20, -5, 0, 4);
  box(g, -1, -1, W + 1, D + 1, 0, 0.6, 1);
  const items = WALLS.map((b) => ({ b, make: (p) => {
    const d = shell(P, WALLS, b, () => 0, (_x, _y, f) => HI * f);
    for (const k of d.skin) line(p, k, "fo");
    line(p, d.lo); line(p, d.sil, "nf sil");
  } }));
  const piece = (b, make) => items.push({ b, make });
  piece([3, 11, 31, 33], (p) => { box(p, 3, 11, 5, 33, 0, 10, 0.6); box(p, 5, 11.6, 31, 32.4, 0, 5, 2); line(p, top(5, 7, 13, 12, 21) + top(5, 7, 23, 12, 31) + seg(P(16, 12.4, 5), P(16, 32, 5))); });
  piece([36, 3, 50, 10], (p) => { box(p, 36, 3, 50, 10, 0, 11, 0.6); line(p, seg(P(43, 10, 1), P(43, 10, 10.4))); });
  piece([4, 49, 13, 76], (p) => { box(p, 4, 49, 7, 76, 0, 9, 1.2); box(p, 7, 49, 14, 76, 0, 5, 1.2); line(p, seg(P(7.5, 62.5, 5), P(14, 62.5, 5))); });
  piece([21, 56, 33, 68], (p) => drum(p, 27, 62, 6, 0, 4.5));
  piece([38, 44, 49, 49], (p) => { box(p, 36, 43.4, 49.5, 48, 0, 4, 0.6); line(p, fy(45, 37, 5, 48.5, 11.5), ""); });
  piece([76, 3, 118, 11], (p) => { box(p, 76, 3, 118, 11, 0, 7.5, 0.6); line(p, top(7.5, 81, 5, 90, 9.4) + top(7.5, 99, 5, 105, 9.4, 2) + top(7.5, 107, 5, 113, 9.4, 2)); });
  piece([84, 20, 108, 29], (p) => box(p, 84, 20, 108, 29, 0, 7.5, 1));
  for (const x of [90, 101]) piece([x - 2.4, 30, x + 2.4, 35], (p) => drum(p, x, 32.8, 2.3, 0, 5.5));
  piece([94, 46, 119, 59], (p) => { box(p, 94, 46, 119, 59, 0, 6, 3); line(p, top(6, 96.5, 48, 116.5, 57, 4), ""); });
  piece([76, 44, 86, 50], (p) => { box(p, 76, 43.5, 86, 50, 0, 7, 1); line(p, top(7, 78, 45, 84, 49, 2)); });
  piece([104, 68, 110, 78], (p) => { drum(p, 108, 72, 3.4, 0, 4.5); box(p, 112, 68.4, 116, 75.6, 0, 8.5, 0.8); });
  // the porch: its deck, a step and two posts
  piece([48, D + 0.1, 76, D + 14], (p) => {
    box(p, 49, D, 75, D + 13, 0, 1.6, 0.6);
    for (let x = 53; x < 74; x += 4) line(p, seg(P(x, D + 1, 1.6), P(x, D + 12, 1.6)));
    box(p, 56, D + 13, 68, D + 17, 0, 0.8, 0.4);
    for (const x of [51.5, 72.5]) bar(p, [x, D + 11, 2], [x, D + 11, HI], 0.9);
  });
  for (const it of order(items)) it.make(g);

  // the roof, in three parts: eaves, hips, a ridge and two courses of tiles on the near slopes
  const parts = PARTS.map(([a, b], k) => {
    const el = mk("g", {}, g), e = k === 1 ? D + 17 : D + 5, lift = k === 1 ? 2.4 : 0, z = HI + lift, R = HI + H + lift;
    const r0 = k === 0 ? a + 30 : a, r1 = k === 2 ? b - 30 : b, A = [r0, M, R], Z = [r1, M, R];
    const rim = [[a, -5, z], [b, -5, z], [b, e, z], [a, e, z]], at = (p, q, t) => P(lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t));
    const base = hull([...rim.map((q) => P(...q)), ...rim.map((q) => P(q[0], q[1], z - 2)), P(...A), P(...Z)]);
    const sil = line(el, poly(fillet(base, base.map(() => 1.2), 3)), "sil");
    let d = seg(P(...A), P(...Z)) + open([P(...rim[3]), P(...rim[2]), P(...rim[1])]) + seg(P(...Z), P(...rim[2]));
    if (k === 0) d += seg(P(...A), P(...rim[3])) + seg(P(...A), P(...rim[0]));
    if (k === 2) d += seg(P(...Z), P(...rim[1]));
    for (const t of [0.34, 0.67]) d += open([at(A, rim[3], t), at(Z, rim[2], t), ...(k === 2 ? [at(Z, rim[1], t)] : [])]);
    line(el, d);
    if (k === 0) { box(el, 34, 46, 42, 53, R - 5, R + 7, 0.8); drum(el, 38, 49.5, 1.7, R + 7, R + 10); }
    return { el, sil, x: (a + b) / 2, z: tween(REST), last: NaN };
  });
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const q of parts) {
      const z = tval(q.z, now);
      if (z !== q.last) { q.last = z; q.el.setAttribute("transform", `translate(0 ${r2(P(0, 0, z)[1] - P(0, 0, 0)[1])})`); }
      if (!tdone(q.z, now)) m = true;
    }
    return m;
  });
  bag.add(B.unregister);
  let act = -2;
  function set(a) {
    if (a === act) return;
    act = a;
    const now = performance.now();
    parts.forEach((q, k) => {
      const n = a < 0 ? Math.abs(k - FAV) : Math.abs(k - a);
      tset(q.z, a < 0 ? REST : [TOP, 47, 36][n], now, n * stag);
      q.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : TOP * 5 + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); set(x < -60 || y < -60 || x > W + 16 || y > D + 28 ? -1 : x < 50 ? 0 : x < 74 ? 1 : 2); },
    leave: () => set(-1),
  }));
  bag.add(() => svg.replaceChildren());
  set(-1);
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "bungalowplan",
  means: "A bungalow plan with a hall down the middle and a porch: the roof floats up off the rooms under the pointer.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[137, 194], [185, 216], [243, 245], null],
  mount,
});

/**
 * Office floor plan: an open-top office. A glazed meeting room with its
 * table fills one end; nine desks stand in rows in the rest. The glass
 * partition follows the pointer along the room: the meeting room and its
 * table grow, and the desks close up to make way. At rest the room is
 * small and the desks stand at ease, the sliding partition bright. The slider is
 * how far the partition may travel.
 *
 * The pattern: one continuous value (a wall's place); a spring, because the
 * pointer moves it all the time. The hit is on the floor, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, lerp, open, poly, prism, proj, ringAt, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 128, D = 92, T = 3, H = 20, MIN = 38, REST = 48;
const WALLS = [[0, 0, W, T, 1], [0, T, T, 12, 1], [0, 12, T, 36, 0.4], [0, 36, T, 56, 1], [0, 56, T, 80, 0.4], [0, 80, T, D, 1], [T, D - T, 92, D, 0.16], [108, D - T, W, D, 0.16], [W - T, T, W, D - T, 0.16]];

// Straight-edged masonry: boxes [x0, y0, x1, y1, f] joined into one shell. Lines between joined boxes
// are left out, convex verticals too. zb and zt give the foot and the top, as functions of (x, y, f).
function shell(P, list, b, zb, zt) {
  const [x0, y0, x1, y1, f] = b, e = 0.05;
  const at = (x, y) => list.reduce((m, o) => (o !== b && x > o[0] && x < o[2] && y > o[1] && y < o[3] ? Math.max(m, o[4]) : m), 0);
  const T = (x, y) => P(x, y, zt(x, y, f)), B = (x, y) => P(x, y, zb(x, y, f));
  const line = (Q, ax, ay, bx, by) => Array.from({ length: 5 }, (_, i) => Q(lerp(ax, bx, i / 4), lerp(ay, by, i / 4)));
  let sil = "", lo = "";
  const side = (ax, ay, bx, by, nx, ny, front) => {
    const alongX = ay === by, lo0 = alongX ? ax : ay, hi0 = alongX ? bx : by;
    const cuts = [lo0, hi0];
    for (const o of list) for (const c of alongX ? [o[0], o[2]] : [o[1], o[3]]) if (c > lo0 && c < hi0) cuts.push(c);
    cuts.sort((p, q) => p - q);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const p = cuts[i], q = cuts[i + 1];
      if (q - p < 0.01) continue;
      const n = at(alongX ? (p + q) / 2 : ax + nx * e, alongX ? ay + ny * e : (p + q) / 2);
      const s = alongX ? [p, ay, q, ay] : [ax, p, ax, q];
      if (n < f) sil += open(line(T, ...s));
      if (front && n === 0) sil += open(line(B, ...s));
    }
  };
  side(x0, y0, x1, y0, 0, -1, false);
  side(x0, y0, x0, y1, -1, 0, false);
  side(x0, y1, x1, y1, 0, 1, true);
  side(x1, y0, x1, y1, 1, 0, true);
  for (const [x, y, flush, c] of [[x0, y1, Math.max(at(x0 - e, y1 - e), at(x0 + e, y1 + e)), at(x0 - e, y1 + e)], [x1, y0, Math.max(at(x1 - e, y0 - e), at(x1 + e, y0 + e)), at(x1 + e, y0 - e)]]) {
    const m = Math.max(flush, c);
    if (m < f) sil += seg(m ? P(x, y, zt(x, y, m)) : B(x, y), T(x, y));
    else if (c >= f) lo += seg(B(x, y), T(x, y));
  }
  const face = (ax, ay, bx, by) => poly(line(B, ax, ay, bx, by).concat(line(T, bx, by, ax, ay)));
  const top = poly(line(T, x0, y0, x1, y0).concat(line(T, x1, y0, x1, y1), line(T, x1, y1, x0, y1), line(T, x0, y1, x0, y0)));
  return { skin: [face(x0, y1, x1, y1), face(x1, y1, x1, y0), top], sil, lo };
}

// Paint order for boxes {b: [x0, y0, x1, y1]}: a box goes before one that stands nearer on x or on y.
function order(items) {
  const first = (a, b) => a[2] <= b[0] + 0.01 || a[3] <= b[1] + 0.01;
  const left = items.slice(), out = [];
  while (left.length) {
    let i = left.findIndex((a) => left.every((o) => o === a || !first(o.b, a.b) || first(a.b, o.b)));
    if (i < 0) i = 0;
    out.push(left.splice(i, 1)[0]);
  }
  return out;
}
function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.02);
  fit(C, [[-3, -3, H], [W + 3, -3, 0], [-3, D + 3, 0], [W + 3, D + 3, -4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [sr, si] = rings(-3, -3, W + 3, D + 3, 3, 1.4);
  put(solid(g), prism(P, front, sr, si, -4, 0));
  const flat = (x0, y0, x1, y1, r, z) => poly(ringAt(P, rrect(x0, y0, x1, y1, r, 5), z));
  const shift = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

  function walls(list, parent) {
    for (const w of list) {
      const d = shell(P, WALLS, w, () => 0, (_x, _y, f) => H * f);
      for (const k of d.skin) mk("path", { class: "fo", d: k }, parent);
      mk("path", { class: "nf lo", d: d.lo }, parent);
      mk("path", { class: "nf sil", d: d.sil }, parent);
      if (w[4] === 0.4) {
        const m = (w[1] + w[3]) / 2;
        mk("path", { class: "nf lo", d: seg(P(T / 2, w[1], H * 0.96), P(T / 2, w[3], H * 0.96)) + seg(P(T / 2, m, H * 0.4), P(T / 2, m, H * 0.96)) }, parent);
      }
    }
  }
  walls(WALLS.slice(0, 6), g);
  const drumPaths = (x, y, r, z0, z1) => prism(P, front, shift(circ(r, 18), x, y), shift(circ(r - 0.7, 18), x, y), z0, z1);

  // the meeting room: the far chairs, the table, the near chairs, then the glass
  const room = mk("g", {}, g), seats = [0, 1, 2, 3];
  const back = seats.map(() => solid(room)), table = solid(room), inlay = mk("path", { class: "nf lo" }, room), fore = seats.map(() => solid(room));
  const pane = mk("path", { class: "nf sil hi" }, g), mull = mk("path", { class: "nf lo" }, g);
  // the desks, three columns of three: drawn once, then moved along the floor by columns
  const desks = [0, 1, 2].map(() => mk("g", {}, g));
  desks.forEach((c) => [7, 33, 59].forEach((y) => {
    const s = solid(c), [a, b] = rings(0, y, 14, y + 10, 1.2, 0.7);
    put(s, prism(P, front, a, b, 0, 6.5));
    const m = solid(c), [d, e] = rings(2.6, y + 2, 11.4, y + 3.2, 0.5, 0.4);
    put(m, prism(P, front, d, e, 7.4, 13.5));
    mk("path", { class: "nf lo", d: flat(3.4, y + 5.4, 10.6, y + 8, 0.6, 6.5) }, c);
    put(solid(c), drumPaths(7, y + 14, 2.7, 0, 4.4));
  }));
  const O = P(0, 0, 0);
  function drawRoom(x) {
    const a = 13, b = x - 10, [r, i] = rings(a, 12, b, D - 16, 5, 1), s = (y, z) => P(x, y, z);
    put(table, prism(P, front, r, i, 0, 7));
    inlay.setAttribute("d", seg(P((a + b) / 2, 22, 7), P((a + b) / 2, D - 26, 7)));
    [back, fore].forEach((row, k) => row.forEach((c, j) => put(c, drumPaths(k ? b + 4.4 : a - 4.4, lerp(19, D - 23, j / 3), 2.8, 0, 4.4))));
    pane.setAttribute("d", poly([s(T, 0), s(D - T, 0), s(D - T, H), s(T, H)]));
    mull.setAttribute("d", [1, 2, 3, 4, 5].map((j) => seg(s(lerp(T, D - T, j / 6), 0), s(lerp(T, D - T, j / 6), H))).join(""));
    desks.forEach((c, j) => {
      const q = P(lerp(x + 4, W - T - 17, j / 2), 0, 0);
      c.setAttribute("transform", "translate(" + (q[0] - O[0]).toFixed(2) + " " + (q[1] - O[1]).toFixed(2) + ")");
    });
  }
  walls(WALLS.slice(6), g);

  const wall = spring(REST);
  let last = NaN;
  const B = register(stage, (dt) => {
    const m = stepS(wall, dt);
    if (wall.x !== last) { last = wall.x; drawRoom(last); }
    return m;
  });
  bag.add(B.unregister);

  let at = null;
  function move(p) {
    const [x, y] = p ? unproj(C, p[0], p[1], 0) : [-99, -99];
    at = x > -14 && x < W + 10 && y > -14 && y < D + 10 ? p : null;
    wall.t = at ? clamp(x, MIN, max) : REST;
    read.textContent = at ? `${Math.round(wall.t * D / 100)} m²` : "rest";
    B.wake();
  }
  move(null);
  bag.add(pointer(stage, { move, leave: () => move(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; move(at); }, destroy: bag.dispose };
}

hairline({
  name: "officeplan",
  means: "An open-top office with a glazed meeting room: its glass partition follows the pointer, and the desks close up to make way.",
  rules: [1, 3, 5, 8],
  range: [62, 67, 72],
  tour: [[240, 165], [165, 140], [205, 150], null],
  mount,
});

/**
 * Villa roof-off plan: an L-shaped villa on its terrace with a pool in the
 * crook. Solid walls stand at the back, the garden side is glass from floor
 * to roof, and a flat roof with three skylights covers the L. The roof lifts
 * where the pointer is and stays low at the far side, so the nearest rooms
 * open first. At rest it hovers tilted, its edge bright. The slider is how
 * high the near side may go.
 *
 * The pattern: one plane with a lift and two slopes, three springs, because
 * the pointer moves them all the time. The hit is on the roof's closed plane.
 */
const {
  Cam, circ, clamp, facing, fit, lerp, open, poly, prism, proj, ringAt, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 118, D = 100, T = 2.6, H = 15, A = 38, L = 42, TH = 3;
const WALLS = [[4, 4, W, 4 + T, 1], [4, 4 + T, 4 + T, 16, 1], [4, 16, 4 + T, 34, 0.4], [4, 34, 4 + T, D - 4, 1], [W - T, 4 + T, W, A, 0.2], [62, 4 + T, 62 + T, 24, 0.6], [4 + T, A - T, 26, A, 0.5], [4 + T, D - 4 - T, L, D - 4, 0.2]];
const ROOF = [[1, 1, W + 3, A + 3, 1], [1, A + 3, L + 3, D - 1, 1]];
// the glazed garden side, as runs of posts
const GLASS = [[L, A, W, A, 6], [L, A, L, D - 4, 5], [W, 4, W, A, 2], [4, D - 4, L, D - 4, 2]];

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
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-3, -3, H + TH + 56], [W + 6, -3, H], [-3, D + 3, H], [W + 6, D + 3, -4]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [sr, si] = rings(-3, -3, W + 6, D + 3, 4, 1.4);
  put(solid(g), prism(P, front, sr, si, -4, 0));
  const flat = (x0, y0, x1, y1, r, z) => poly(ringAt(P, rrect(x0, y0, x1, y1, r, 6), z));
  const shift = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  // the pool in the crook: coping, the far sides going down, the water line and the steps
  mk("path", { class: "nf", d: flat(54, 49, 112, 81, 5, 0) }, g);
  mk("path", { class: "nf lo", d: flat(56.5, 51.5, 109.5, 78.5, 3, 0) + open([P(57, 78, -2.5), P(57, 55.5, -2.5), P(60.5, 52, -2.5), P(109, 52, -2.5)])
    + [0, 1, 2].map((i) => open([P(109.5 - i * 3 - 3, 52, -2.5), P(109.5 - i * 3 - 3, 62, -2.5)])).join("")
    + seg(P(70, 66, -2.5), P(80, 66, -2.5)) + seg(P(78, 71, -2.5), P(92, 71, -2.5)) }, g);

  const items = [];
  const box = (x0, y0, x1, y1, h, r, more) => items.push({ b: [x0, y0, x1, y1], make: (p) => {
    const [a, i] = rings(x0, y0, x1, y1, r, 0.7), s = solid(p);
    put(s, prism(P, front, a, i, 0, h));
    if (more) mk("path", { class: "nf lo", d: more }, s.g);
  } });
  const drum = (x, y, r, h) => items.push({ b: [x - r, y - r, x + r, y + r], make: (p) => put(solid(p), prism(P, front, shift(circ(r, 20), x, y), shift(circ(r - 0.8, 20), x, y), 0, h)) });
  for (const w of WALLS) items.push({ b: w, make: (p) => {
    const d = shell(P, WALLS, w, () => 0, (_x, _y, f) => H * f);
    for (const k of d.skin) mk("path", { class: "fo", d: k }, p);
    mk("path", { class: "nf lo", d: d.lo }, p);
    mk("path", { class: "nf sil", d: d.sil }, p);
  } });
  // living room, kitchen, bedroom
  box(70, 8, 98, 13, 8.5, 1.2);
  box(70, 13.2, 98, 20, 4.5, 1.4, seg(P(84, 13.6, 4.5), P(84, 20, 4.5)));
  drum(84, 28, 4.6, 3.6);
  box(24, 7.4, 60, 14.5, 7, 1, flat(30, 8.8, 38, 13, 1.2, 7) + poly(ringAt(P, shift(circ(1.9, 14), 47, 11), 7)) + poly(ringAt(P, shift(circ(1.9, 14), 53, 11), 7)));
  box(34, 22, 54, 30, 6, 1.2);
  box(7, 52, 34, 76, 5.5, 2, flat(9, 54, 15.5, 63, 1.6, 5.5) + flat(9, 65, 15.5, 74, 1.6, 5.5) + open([P(19, 52.6, 5.5), P(19, 76, 5.5), P(19, 76, 1)]));
  box(8, 84, 26, 91, 9, 1);
  // two sun loungers by the pool
  for (const x of [64, 84]) box(x, 86, x + 14, 93, 2.6, 1.2, seg(P(x + 4.5, 86.4, 2.6), P(x + 4.5, 93, 2.6)));
  // glass: posts, rails and nothing between them
  for (const [x0, y0, x1, y1, n] of GLASS) items.push({ b: [x0, y0, x1, y1], make: (p) => {
    const q = (t, z) => P(lerp(x0, x1, t), lerp(y0, y1, t), z);
    mk("path", { class: "nf lo", d: seg(q(0, H), q(1, H)) + seg(q(0, 0), q(1, 0)) + Array.from({ length: n + 1 }, (_, i) => seg(q(i / n, 0), q(i / n, H))).join("") }, p);
  } });
  for (const it of order(items)) it.make(g);

  // the roof: its two wings share one tilted plane
  const roof = mk("g", {}, g), skins = ROOF.map(() => [0, 1, 2].map(() => mk("path", { class: "fo" }, roof)));
  const marks = mk("path", { class: "nf lo" }, roof), edge = mk("path", { class: "nf sil hi" }, roof);
  const lights = mk("path", { class: "nf" }, roof);
  const lift = spring(0), tx = spring(0), ty = spring(0), CX = 50, CY = 42;
  const up = (x, y) => Math.max(0.4, lift.x + tx.x * (x - CX) + ty.x * (y - CY));
  const IN = [[3.6, 3.6], [W + 0.4, 3.6], [W + 0.4, A + 0.4], [L + 0.4, A + 0.4], [L + 0.4, D - 3.6], [3.6, D - 3.6]];
  const SKY = [[70, 12, 96, 28], [13, 54, 31, 80], [14, 12, 40, 28]];
  let last = "";
  function draw() {
    const key = [lift.x, tx.x, ty.x].map((v) => v.toFixed(4)).join();
    if (key === last) return;
    last = key;
    const R = (x, y, h) => P(x, y, H + h + up(x, y));
    let sil = "";
    ROOF.forEach((b, i) => {
      const d = shell(P, ROOF, b, (x, y) => H + up(x, y), (x, y) => H + TH + up(x, y));
      d.skin.forEach((k, j) => skins[i][j].setAttribute("d", k));
      sil += d.sil;
    });
    edge.setAttribute("d", sil);
    const sky = (b, r, h) => poly(rrect(...b, r, 4).map((q) => R(q.u, q.v, h)));
    lights.setAttribute("d", SKY.map((b) => sky(b, 1.6, TH)).join(""));
    marks.setAttribute("d", poly(IN.map(([x, y]) => R(x, y, TH))) + SKY.map(([a, b, c, d]) => sky([a + 2, b + 2, c - 2, d - 2], 1, TH)).join(""));
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const s of [lift, tx, ty]) m = stepS(s, dt) || m;
    draw();
    return m;
  });
  bag.add(B.unregister);

  let at = null;
  function move(p) {
    const [x, y] = p ? unproj(C, p[0], p[1], H) : [-99, -99];
    at = x > -12 && x < W + 14 && y > -12 && y < D + 12 ? p : null;
    if (at) {
      lift.t = max;
      tx.t = clamp((x - CX) / 60, -1, 1) * 0.12;
      ty.t = clamp((y - CY) / 50, -1, 1) * 0.12;
    } else { lift.t = 7; tx.t = 0.05; ty.t = 0.03; }
        const hgt = at ? lift.t + tx.t * (clamp(x, 1, W) - CX) + ty.t * (clamp(y, 1, D) - CY) : 0;
    read.textContent = at ? `${(hgt / 10).toFixed(1)} m` : "rest";
    B.wake();
  }
  move(null);
  bag.add(pointer(stage, { move, leave: () => move(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; move(at); }, destroy: bag.dispose };
}

hairline({
  name: "villaplan",
  means: "An L-shaped villa round its pool: the flat roof lifts off the rooms, highest on the side where the pointer is.",
  rules: [1, 3, 5, 8],
  range: [30, 44, 56],
  tour: [[120, 170], [280, 150], [200, 110], null],
  mount,
});

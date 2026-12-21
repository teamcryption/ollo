/**
 * Basement plan: a cellar dug under a lawn, cut open. A stair climbs to a
 * hatch, a plant room holds the boiler and tank, a cinema faces its screen.
 * The lawn above is one thick lid of turf on four rams in the corners: it
 * lifts higher as the pointer comes near, and settles as it leaves. At rest
 * it stands a little raised, its edge bright. The slider is how high it goes.
 *
 * The pattern: one spring where the pointer is, with a falloff; the hit is
 * measured from the lid's closed middle, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 120, D = 92, T = 3, H = 20, LT = 7, REST = 15, PX = 62;
const WALLS = [
  [0, 0, W, T, 1], [0, T, T, D, 1], [W - T, T, W, D, 0.2], [T, D - T, W - T, D, 0.2],
  [PX, 22, PX + T, 42, 0.7], [PX, 58, PX + T, D - T, 0.7],
];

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
  let max = value, at = null;
  const C = Cam(45, 0.5, 1.78);
  fit(C, [[-4, -4, H + max + LT + 28], [W + 4, -4, -6], [-4, D + 4, -6], [W + 4, D + 4, -6], [W, D, H + 44 + LT]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  put(solid(g), prism(P, front, ...rings(-4, -4, W + 4, D + 4, 4, 1.6), -6, 0));
  const shift = (r, x, y, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const flat = (x0, y0, x1, y1, r, z) => poly(ringAt(P, rrect(x0, y0, x1, y1, r, 4), z));
  const items = [];
  const box = (x0, y0, x1, y1, h, r, more, z0 = 0) => items.push({ b: [x0, y0, x1, y1], make: (p) => {
    const s = solid(p);
    put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, 0.9), z0, h));
    if (more) mk("path", { class: "nf lo", d: more }, s.g);
  } });
  const drum = (x, y, r, h, more) => items.push({ b: [x - r, y - r, x + r, y + r], make: (p) => {
    const s = solid(p);
    put(s, prism(P, front, shift(r, x, y), shift(r - 1, x, y), 0, h));
    if (more) mk("path", { class: "nf lo", d: more }, s.g);
  } });
  for (const w of WALLS) items.push({ b: w, make: (p) => {
    const d = shell(P, WALLS, w, () => 0, (_x, _y, f) => H * f);
    for (const k of d.skin) mk("path", { class: "fo", d: k }, p);
    mk("path", { class: "nf lo", d: d.lo }, p);
    mk("path", { class: "nf sil", d: d.sil }, p);
  } });
  // the cinema: a screen on the back wall, two rows of three deep seats
  items.push({ b: [T, 12, T + 0.2, 78], make: (p) => {
    mk("path", { class: "nf", d: poly([P(T, 14, 6), P(T, 76, 6), P(T, 76, 18), P(T, 14, 18)]) }, p);
    mk("path", { class: "nf lo", d: poly([P(T, 16, 7.6), P(T, 74, 7.6), P(T, 74, 16.4), P(T, 16, 16.4)]) }, p);
  } });
  for (const x of [26, 42]) for (const y of [20, 38, 56]) box(x, y, x + 11, y + 14, 4.2, 2.2, flat(x + 7.5, y + 1, x + 11, y + 13, 1.4, 9.5) + flat(x + 1, y + 1, x + 7.5, y + 3, 0.8, 6.5) + flat(x + 1, y + 11, x + 7.5, y + 13, 0.8, 6.5), 0);
  for (const x of [26, 42]) for (const y of [20, 38, 56]) items.push({ b: [x + 7.5, y + 1, x + 11, y + 13], make: (p) => put(solid(p), prism(P, front, ...rings(x + 7.5, y + 0.5, x + 11, y + 13.5, 1.4, 0.7), 4.2, 9.5)) });
  // the plant room: boiler, tank, and the pipe between them
  drum(78, 74, 7, 15, open(ringAt(P, run(shift(7, 78, 74), front), 11)));
  box(98, 64, 112, 84, 17, 2, flat(101, 67, 109, 81, 1.2, 17) + seg(P(112, 70, 4), P(112, 70, 14)));
  items.push({ b: [84, 70, 98, 72], make: (p) => mk("path", { class: "nf", d: open([P(85, 72, 6), P(92, 72, 6), P(92, 72, 13), P(98, 72, 13)]) }, p) });
  // the stair: a straight flight up the back wall to the hatch
  for (let k = 0; k < 7; k++) { const x = 72 + k * 6; box(x, T + 1, x + 6, T + 15, H - 2 - k * 2.8, 0.6); }
  // the rams under the lid's four corners: a sleeve standing on the floor
  const CORN = [[8, 8], [W - 8, 8], [8, D - 8], [W - 8, D - 8]];
  for (const [x, y] of CORN) items.push({ b: [x - 3, y - 3, x + 3, y + 3], make: (p) => put(solid(p), prism(P, front, shift(2.6, x, y, 16), shift(2, x, y, 16), 0, H)) });
  for (const it of order(items)) it.make(mk("g", {}, g));
  const rods = CORN.map(() => solid(g));

  // the lawn: one lid of turf over earth, with a tree, shrubs, stepping stones and the stair's hatch
  const lid = mk("g", {}, g), body = solid(lid);
  put(body, prism(P, front, ...rings(-2, -2, W + 2, D + 2, 3, 1.2), H, H + LT));
  mk("path", { class: "nf lo", d: open(ringAt(P, run(rrect(-2, -2, W + 2, D + 2, 3, 4), front), H + LT - 2.4)) }, lid);
  const top = H + LT, lo = (d) => mk("path", { class: "nf lo", d }, lid), mid = (d) => mk("path", { class: "nf", d }, lid);
  mid(flat(70, 4, 94, 18, 1.2, top));
  lo(seg(P(82, 4, top), P(82, 18, top)) + seg(P(75, 11, top), P(78, 11, top)) + seg(P(86, 11, top), P(89, 11, top)));
  lo([[60, 30], [52, 42], [44, 54], [34, 64], [22, 72]].map(([x, y]) => poly(ringAt(P, shift(3.6, x, y, 16), top))).join(""));
  for (const [x, y, r] of [[104, 36, 6], [96, 52, 4.4]]) {
    const pts = [];
    for (let k = 0; k <= 5; k++) { const t = (k / 5) * Math.PI / 2; pts.push(...ringAt(P, shift(r * Math.cos(t) + 0.1, x, y, 20), top + r * 0.8 * Math.sin(t))); }
    mk("path", { class: "sil", d: poly(hull(pts)) }, lid);
  }
  put(solid(lid), prism(P, front, shift(1.6, 22, 30, 14), shift(1, 22, 30, 14), top, top + 12));
  const crown = [];
  for (let k = 0; k <= 8; k++) { const t = (k / 8 - 0.5) * Math.PI; crown.push(...ringAt(P, shift(11 * Math.cos(t) + 0.1, 22, 30), top + 20 + 9 * Math.sin(t))); }
  mk("path", { class: "sil", d: poly(hull(crown)) }, lid);
  lo(open([P(22, 30, top + 12), P(22, 30, top + 19)]) + open([P(22, 30, top + 15), P(26, 27, top + 19)]));
  body.sil.classList.add("hi");

  const lift = spring(REST), up = P(0, 0, 1)[1] - P(0, 0, 0)[1];
  let last = NaN;
  function draw() {
    if (lift.x === last) return;
    last = lift.x;
    lid.setAttribute("transform", `translate(0 ${(lift.x * up).toFixed(2)})`);
    CORN.forEach(([x, y], i) => put(rods[i], prism(P, front, shift(1.5, x, y, 14), shift(0.9, x, y, 14), H - 2, H + lift.x)));
  }
  const B = register(stage, (dt) => { const m = stepS(lift, dt); draw(); return m; });
  bag.add(B.unregister);
  const mid0 = P(W / 2, D / 2, H);
  function move(p) {
    const dd = p ? Math.hypot((p[0] - mid0[0]) / 1.4, p[1] - mid0[1]) : 999;
    at = dd < 120 ? p : null;
    lift.t = at ? REST + (max - REST) * clamp(1.3 - dd / 100, 0.31, 1) : REST;
    read.textContent = at ? Math.round(lift.t * 5) + " cm" : "rest";
    B.wake();
  }
  move(null);
  bag.add(pointer(stage, { move, leave: () => move(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; move(at); }, destroy: bag.dispose };
}

hairline({
  name: "basementplan",
  means: "A cellar cut open under a lawn, stair, plant room and cinema: the turf lid rises on its rams as the pointer comes near.",
  rules: [1, 3, 5, 8],
  range: [30, 38, 44],
  tour: [[200, 191], [120, 200], [280, 180], null],
  mount,
});

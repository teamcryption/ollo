/**
 * Courtyard house plan: a square ring of rooms with the roof off, round a
 * court with one tree. The court is roofed by a glazed pyramid in four hinged
 * leaves. Each leaf swings up and out as the pointer comes near its side, so
 * the glass opens like a flower round the tree. At rest it is shut but for
 * one leaf, ajar and bright. The slider is how far a leaf may open.
 *
 * The pattern: a field that falls off, on four hinges, each with a spring;
 * the hit is on the plane of the court's rail, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 124, T = 3, H = 15, A = 37, Z = W - A, M = W / 2, HALF = M - A, GZ = 16, PITCH = 48 * Math.PI / 180, LEN = HALF / Math.cos(PITCH);
// walls [x0, y0, x1, y1, share of the full height]: whole at the back, cut low at the front
const WALLS = [
  [0, 0, W, T, 1], [0, T, T, W, 1], [W - T, T, W, 22, 0.22], [W - T, 34, W, W, 0.22], [T, W - T, W - T, W, 0.22],
  [A - T, T, A, 12, 0.7], [A - T, 26, A, A, 0.7], [T, A, 12, A + T, 0.7], [26, A, A, A + T, 0.7],
  [T, Z - T, 12, Z, 0.5], [26, Z - T, A, Z, 0.5], [Z, T, Z + T, 12, 0.5], [Z, 26, Z + T, A, 0.5],
  [A, Z, A + T, 96, 0.3], [A, 110, A + T, W - T, 0.3], [Z, Z, 96, Z + T, 0.3], [110, Z, W - T, Z + T, 0.3],
];
const SIDES = [[0, -1], [-1, 0], [1, 0], [0, 1]], REST = [0, 0, 18, 0], FAV = 2;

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
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-4, -4, 46], [W + 4, -4, -4], [-4, W + 4, -4], [W + 4, W + 4, -4]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  put(solid(g), prism(P, front, ...rings(-4, -4, W + 4, W + 4, 4, 1.6), -5, 0));
  const items = [];
  const shift = (r, x, y, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const flat = (x0, y0, x1, y1, r, z) => poly(ringAt(P, rrect(x0, y0, x1, y1, r, 4), z));
  const box = (x0, y0, x1, y1, h, r, more) => items.push({ b: [x0, y0, x1, y1], make: (p) => {
    const s = solid(p);
    put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, 0.9), 0, h));
    if (more) mk("path", { class: "nf lo", d: more }, s.g);
  } });
  const drum = (x, y, r, h) => items.push({ b: [x - r, y - r, x + r, y + r], make: (p) => put(solid(p), prism(P, front, shift(r, x, y), shift(r - 1, x, y), 0, h)) });
  for (const w of WALLS) items.push({ b: w, make: (p) => {
    const d = shell(P, WALLS, w, () => 0, (_x, _y, f) => H * f);
    for (const k of d.skin) mk("path", { class: "fo", d: k }, p);
    mk("path", { class: "nf lo", d: d.lo }, p);
    mk("path", { class: "nf sil", d: d.sil }, p);
  } });
  // kitchen: counter and round table; bedroom: bed; study desk; lounge: corner sofa; bath
  box(45, 4, 80, 12, 8, 1, flat(50, 5.6, 58, 10.4, 1, 8) + poly(ringAt(P, shift(1.8, 68, 8, 14), 8)) + poly(ringAt(P, shift(1.8, 74, 8, 14), 8)));
  drum(62, 26, 6, 6);
  drum(50, 26, 2.6, 4); drum(74, 26, 2.6, 4);
  box(4.5, 48, 30, 70, 5, 2, flat(6.5, 50, 12.5, 58, 1.4, 5) + flat(6.5, 60, 12.5, 68, 1.4, 5) + open([P(16, 48.6, 5), P(16, 70, 5), P(16, 70, 0.8)]));
  box(8, 5, 28, 13, 7, 1);
  drum(18, 20, 3, 4.4);
  box(92, 4.5, 118, 13, 5, 2, seg(P(105, 5.2, 5), P(105, 13, 5)));
  drum(104, 24, 4.6, 3.4);
  box(52, 108, 74, 118, 5, 4.5, flat(54.5, 110.4, 71.5, 115.8, 2.8, 5));
  box(94, 48, 114, 74, 5, 2, flat(96, 50, 102, 60, 1.4, 5) + flat(96, 62, 102, 72, 1.4, 5) + open([P(105, 48.6, 5), P(105, 74, 5), P(105, 74, 0.8)]));
  box(8, 94, 22, 114, 6, 1.4);
  box(96, 98, 116, 106, 4.6, 2);

  // the court: paving, the tree in its ring, and a rail on posts that carries the glass
  const rail = (i) => {
    const [a, b] = [[[A, A], [Z, A]], [[A, A], [A, Z]], [[Z, A], [Z, Z]], [[A, Z], [Z, Z]]][i], q = (t, z) => P(lerp(a[0], b[0], t), lerp(a[1], b[1], t), z);
    mk("path", { class: "nf", d: seg(q(0, GZ), q(1, GZ)) + seg(q(0, GZ - 1.6), q(1, GZ - 1.6)) + seg(q(0, 0), q(0, GZ)) + seg(q(1, 0), q(1, GZ)) }, items.g);
  };
  const leaves = [];
  const leaf = (i) => leaves[i] = { sil: mk("path", { class: "sil" }, items.g), bars: mk("path", { class: "nf lo" }, items.g), s: spring(REST[i]), last: NaN };
  items.push({ b: [A + T, A + T, Z - T, Z - T], make: (p) => {
    items.g = p;
    mk("path", { class: "nf lo", d: flat(A + 5, A + 5, Z - 5, Z - 5, 3, 0) }, p);
    rail(0); rail(1);
    leaf(0); leaf(1);
    put(solid(p), prism(P, front, shift(8, M, M), shift(6.6, M, M), 0, 2.4));
    put(solid(p), prism(P, front, shift(1.5, M, M, 14), shift(0.9, M, M, 14), 2.4, 15));
    const crown = [];
    for (let k = 0; k <= 8; k++) { const t = (k / 8 - 0.5) * Math.PI; crown.push(...ringAt(P, shift(10 * Math.cos(t) + 0.1, M, M), 22 + 8.5 * Math.sin(t))); }
    mk("path", { class: "sil", d: poly(hull(crown)) }, p);
    mk("path", { class: "nf lo", d: open([P(M, M, 15), P(M, M, 23)]) + open([P(M, M, 19), P(M + 4, M - 2, 23)]) + open([P(M, M, 17), P(M - 2, M + 4, 21)]) }, p);
  } });
  for (const it of order(items)) it.make(mk("g", {}, g));
  items.g = mk("g", {}, g);
  rail(2); rail(3);
  leaf(2); leaf(3);

  function draw(i) {
    const L = leaves[i], s = L.s.x;
    if (s === L.last) return;
    L.last = s;
    const [nx, ny] = SIDES[i], a = PITCH + s * Math.PI / 180, e = 0.8;
    // t runs along the hinge, -1 to 1; k runs from the hinge to the tip
    const q = (t, k) => { const r = HALF - Math.cos(a) * LEN * k, w = t * (HALF - e); return P(M + nx * r - ny * w, M + ny * r + nx * w, GZ + 0.6 + Math.sin(a) * LEN * k); };
    L.sil.setAttribute("d", poly([q(-1, 0), q(1, 0), q(0.02, 0.98), q(-0.02, 0.98)]));
    L.bars.setAttribute("d", poly([q(-0.84, 0.07), q(0.84, 0.07), q(0, 0.86)]) + seg(q(0, 0.07), q(0, 0.86)) + seg(q(-0.56, 0.33), q(0.56, 0.33)) + seg(q(-0.28, 0.6), q(0.28, 0.6)));
  }
  const B = register(stage, (dt) => {
    let m = false;
    leaves.forEach((L, i) => { m = stepS(L.s, dt) || m; draw(i); });
    return m;
  });
  bag.add(B.unregister);

  const REACH = 62;
  function move(p) {
    const [x, y] = p ? unproj(C, p[0], p[1], GZ) : [-99, -99];
    at = x > -14 && x < W + 14 && y > -14 && y < W + 14 ? p : null;
    let best = FAV, bd = 999;
    const ds = SIDES.map(([nx, ny], i) => { const d = Math.hypot(x - M - nx * HALF, y - M - ny * HALF); if (at && d < bd) { bd = d; best = i; } return d; });
    leaves.forEach((L, i) => {
      L.s.t = at ? max * (i === best ? 1 : clamp(1 - (ds[i] - bd) / REACH, 0.75, 1)) : REST[i];
      L.sil.classList.toggle("hi", i === best);
    });
    read.textContent = at ? Math.round(leaves[best].s.t) + "°" : "rest";
    B.wake();
  }
  move(null);
  bag.add(pointer(stage, { move, leave: () => move(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; move(at); }, destroy: bag.dispose };
}

hairline({
  name: "courtyardplan",
  means: "A ring of rooms round a tree court: the four glass leaves over the court swing open, widest on the pointer's side.",
  rules: [1, 3, 5, 8],
  range: [30, 42, 56],
  tour: [[228, 187], [150, 180], [200, 140], null],
  mount,
});

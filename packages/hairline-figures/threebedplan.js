/**
 * Three-bedroom plan: an open-top flat on one slab. Three bedrooms stand along
 * the back, a double, a guest room and a twin; across the hall are the
 * bathroom, a small terrace and the open living room with its kitchen. Every
 * door turns on its hinge over the dashed arc of its swing: the nearer the
 * pointer, the wider it opens. At rest the doors stand unevenly ajar, the
 * guest room's bright. The slider is how far they open.
 *
 * The pattern: a falloff over a plane (terrain), one spring per door; the hit
 * is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rad, ringAt, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 140, D = 100, T = 2.6, HI = 16, DH = 24;
// walls [x0, y0, x1, y1, share of the height]
const WALLS = [
  [0, 0, 14, T, 1], [14, 0, 32, T, 0.45], [32, 0, 70, T, 1], [70, 0, 90, T, 0.45], [90, 0, 114, T, 1], [114, 0, 134, T, 0.45], [134, 0, W, T, 1],
  [0, T, T, 60, 1], [0, 60, T, 78, 0.5], [0, 78, T, 86, 1],
  [50, T, 50 + T, 40, 0.5], [95, T, 95 + T, 40, 0.5],
  [T, 40, 34, 40 + T, 0.5], [48, 40, 54, 40 + T, 0.5], [68, 40, 99, 40 + T, 0.5], [113, 40, W - T, 40 + T, 0.5],
  [T, 55, 18, 55 + T, 0.5], [32, 55, 44, 55 + T, 0.5], [44, 55, 44 + T, 86, 0.5], [T, 86 - T, 44, 86, 0.22],
  [44, 86, 44 + T, D, 0.22], [44 + T, D - T, W - T, D, 0.22], [W - T, T, W, 43, 0.22], [W - T, 57, W, D, 0.22],
];
// doors: hinge, closed bearing, which way they turn, rest angle
const DOORS = [
  { x: 48, y: 41, a: 180, s: 1, rest: 14 }, { x: 54, y: 41, a: 0, s: -1, rest: 32 }, { x: 99, y: 41, a: 0, s: -1, rest: 16 },
  { x: 32, y: 56, a: 180, s: -1, rest: 10 }, { x: W - 1.3, y: 57, a: 270, s: -1, rest: 12 },
];
const FAV = 1, DW = 13.6;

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
  const C = Cam(45, 0.5, 1.74);
  fit(C, [[-3, -3, HI], [W + 3, -3, 0], [-3, D + 3, 0], [W + 3, D + 3, -5]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (to, d, cls = "nf lo") => mk("path", { d, class: cls }, to);
  const [sr, si] = rings(-3, -3, W + 3, D + 3, 3, 1.4);
  put(solid(g), prism(P, front, sr, si, -5, 0));
  const flat = (x0, y0, x1, y1, r, z) => poly(ringAt(P, rrect(x0, y0, x1, y1, r, 5), z));
  const disc = (x, y, r) => circ(r, 24).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const bear = (q, a, l) => { const t = rad(q.a + q.s * a); return [q.x + l * Math.cos(t), q.y + l * Math.sin(t)]; };

  // on the floor: the rug, and the swing of every door as a plan draws it
  line(g, flat(54, 62, 92, 90, 3, 0));
  for (const q of DOORS) line(g, open([...Array.from({ length: 13 }, (_, i) => P(...bear(q, i * 7.5, DW), 0)), P(q.x, q.y, 0)]), "nf dash");

  const items = [], doors = [];
  for (const w of WALLS) items.push({ b: w, make: (p) => {
    const d = shell(P, WALLS, w, () => 0, (_x, _y, f) => HI * f);
    for (const k of d.skin) line(p, k, "fo");
    line(p, d.lo);
    line(p, d.sil, "nf sil");
  } });
  const box = (x0, y0, x1, y1, h, r, more, z = 0) => items.push({ b: [x0, y0, x1, y1], make: (p) => {
    const [a, b] = rings(x0, y0, x1, y1, r, 0.8), s = solid(p);
    put(s, prism(P, front, a, b, z, z + h));
    if (more) line(s.g, more);
  } });
  const drum = (x, y, r, h, more) => items.push({ b: [x - r, y - r, x + r, y + r], make: (p) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), disc(x, y, r - 0.8), 0, h));
    if (more) line(s.g, more);
  } });
  // the double bedroom: bed against the left wall, wardrobe on the back wall
  box(4, 12, 30, 34, 6, 2, flat(6, 14, 12, 22, 1.6, 6) + flat(6, 24, 12, 32, 1.6, 6) + open([P(16, 12.6, 6), P(16, 34, 6), P(16, 34, 1)]));
  box(35, 3.4, 49, 11, 13, 0.8, seg(P(42, 11, 0.8), P(42, 11, 12.4)));
  // the guest room: a bed under the window and a desk
  box(72, 4, 90, 30, 6, 2, flat(74, 6, 88, 12, 1.6, 6) + open([P(72, 16, 1), P(72, 16, 6), P(89.4, 16, 6)]));
  box(55, 4, 67, 11, 7, 0.8, flat(58, 5.6, 64, 8.6, 0.6, 7));
  // the twin room
  for (const x of [113.6, 126]) box(x, 4, x + 9.6, 28, 5.4, 1.6, flat(x + 1.6, 5.6, x + 8, 10.4, 1.4, 5.4) + open([P(x, 14, 1), P(x, 14, 5.4), P(x + 9, 14, 5.4)]));
  // the bathroom: tub, basin, toilet
  box(4, 60, 14, 82, 5.4, 2.6, flat(5.8, 61.8, 12.2, 80.2, 2.8, 5.4));
  box(36, 60, 43, 70, 7, 1.2, poly(ringAt(P, disc(39.5, 65, 2.5), 7)));
  drum(31, 78, 3.8, 4.4, poly(ringAt(P, disc(31, 78, 2.3), 4.4)));
  // the living room: sofa, round table, then island with stools and the kitchen run
  box(56, 88, 88, 92, 10, 1.6);
  box(56, 79, 88, 87.8, 5, 1.6, seg(P(72, 79.6, 5), P(72, 87.4, 5)));
  drum(72, 69, 5.6, 4);
  box(107, 62, 116, 90, 8, 1.2);
  for (const y of [68, 76, 84]) drum(102, y, 2.5, 5.4);
  box(126, 60, 137, 95, 8, 1, [[129, 66], [134, 66], [129, 72], [134, 72]].map(([x, y]) => poly(ringAt(P, disc(x, y, 1.8), 8))).join("") + flat(128, 80, 135, 89, 1.4, 8));
  // the terrace: a table, a stool and a planter
  drum(27, 94, 4.2, 6);
  drum(18, 94, 2.5, 4);
  box(3, 89, 11, 99, 5, 1, flat(4.6, 90.6, 9.4, 97.4, 0.8, 5));
  // a door holds its whole swing in the paint order, so nothing changes places when it turns
  DOORS.forEach((q, i) => {
    const [ax, ay] = bear(q, 0, DW), [bx, by] = bear(q, 90, DW);
    items.push({ b: [Math.min(q.x, ax, bx), Math.min(q.y, ay, by), Math.max(q.x, ax, bx), Math.max(q.y, ay, by)], make: (p) => {
      const el = mk("g", {}, p);
      doors[i] = { ...q, c: [(ax + bx) / 2, (ay + by) / 2], sil: line(el, "", "sil"), mark: line(el, ""), v: spring(q.rest), last: NaN };
    } });
  });
  for (const it of order(items)) it.make(g);

  const B = register(stage, (dt) => {
    let m = false;
    for (const q of doors) {
      if (stepS(q.v, dt)) m = true;
      if (q.v.x === q.last) continue;
      const a = q.last = q.v.x, [tx, ty] = bear(q, a, DW), n = rad(q.a + q.s * a + 90), dx = 0.6 * Math.cos(n), dy = 0.6 * Math.sin(n);
      const foot = [[q.x + dx, q.y + dy], [tx + dx, ty + dy], [tx - dx, ty - dy], [q.x - dx, q.y - dy]];
      q.sil.setAttribute("d", poly(hull(foot.flatMap(([x, y]) => [P(x, y, 0), P(x, y, DH)]))));
      const at = (u, z) => { const [x, y] = bear(q, a, u * DW); return P(x, y, z); };
      q.mark.setAttribute("d", poly([at(0.2, 3), at(0.8, 3), at(0.8, 10), at(0.2, 10)]) + poly([at(0.2, 13), at(0.8, 13), at(0.8, 21), at(0.2, 21)]));
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    const o = p && unproj(C, p[0], p[1], 0), far = doors.map((q) => (o ? Math.hypot(o[0] - q.c[0], o[1] - q.c[1]) : 0));
    const act = o ? far.indexOf(Math.min(...far)) : FAV;
    doors.forEach((q, i) => {
      q.v.t = o ? lerp(4, max, clamp(1 - (far[i] - far[act]) / 95, 0, 1)) : q.rest;
      q.sil.classList.toggle("hi", i === act);
    });
    read.textContent = o ? Math.round(doors[act].v.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "threebedplan",
  means: "A three-bedroom flat seen from above its walls: every door swings on its hinge, widest at the one nearest the pointer.",
  rules: [1, 3, 5, 6],
  range: [50, 90, 100],
  tour: [[170, 120], [130, 175], [290, 175], null],
  mount,
});

/**
 * Two-bedroom plan: an open-top plan of a flat cut into its four rooms, each
 * a tray with its own floor, cut-down walls and the furniture that names it:
 * a double bedroom, a bathroom, a single bedroom and the living room. The
 * room under the pointer lifts out of the plan, and the rooms beside it come
 * up a little after it. At rest the living room stands slightly proud,
 * bright. The slider is the stagger.
 *
 * The pattern: one of a few fixed areas (tray); a tween per room, and the
 * hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, facing, fit, lerp, open, poly, prism, proj, ringAt, rings, rrect, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 124, D = 92, T = 2.6, FL = 3, HI = 15, UP = 32;
// rooms back to front: footprint, area, rest lift, walls [x0, y0, x1, y1, share] measured from the room's corner
const ROOMS = [
  { at: [0, 0, 69, 44], m2: 16, rest: 5, walls: [[0, 0, 69, T, 1], [0, T, T, 12, 1], [0, 12, T, 32, 0.45], [0, 32, T, 44, 1], [T, 44 - T, 44, 44, 0.3], [58, 44 - T, 69, 44, 0.3], [69 - T, T, 69, 44 - T, 0.3]] },
  { at: [71, 0, W, 44], m2: 7, rest: 0, walls: [[0, 0, 53, T, 1], [0, T, T, 44, 0.3], [T, 44 - T, 10, 44, 0.3], [24, 44 - T, 53, 44, 0.3], [53 - T, T, 53, 44 - T, 0.3]] },
  { at: [0, 46, 47, D], m2: 11, rest: 0, walls: [[0, 0, 28, T, 0.3], [42, 0, 47, T, 0.3], [0, T, T, 46, 1], [T, 46 - T, 47, 46, 0.3], [47 - T, T, 47, 46 - T, 0.3]] },
  { at: [49, 46, W, D], m2: 21, rest: 8, walls: [[0, 0, 9, T, 0.3], [23, 0, 32, T, 0.3], [46, 0, 75, T, 0.3], [0, T, T, 46, 0.3], [T, 46 - T, 75, 46, 0.3], [75 - T, T, 75, 14, 0.3], [75 - T, 28, 75, 46 - T, 0.3]] },
];
const FAV = 3;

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
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-3, -3, HI + FL + UP], [W + 3, -3, 0], [-3, D + 3, 0], [W + 3, D + 3, -4]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [sr, si] = rings(-3, -3, W + 3, D + 3, 3, 1.4);
  put(solid(g), prism(P, front, sr, si, -4, 0));
  for (const { at: [x0, y0, x1, y1] } of ROOMS) mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(x0 + 1, y0 + 1, x1 - 1, y1 - 1, 1, 2), 0)) }, g);

  const flat = (x0, y0, x1, y1, r, z) => poly(ringAt(P, rrect(x0, y0, x1, y1, r, 5), z));
  const move = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  // furniture, drawn once on its room's floor: the whole room then moves as one group
  function furnish(i, items, ox, oy) {
    const Z = FL, box = (x0, y0, x1, y1, h, r, more) => items.push({ b: [ox + x0, oy + y0, ox + x1, oy + y1], make: (p) => {
      const [a, b] = rings(ox + x0, oy + y0, ox + x1, oy + y1, r, 0.8), s = solid(p);
      put(s, prism(P, front, a, b, Z, Z + h));
      if (more) mk("path", { class: "nf lo", d: more }, s.g);
    } });
    const f = (x0, y0, x1, y1, r, h) => flat(ox + x0, oy + y0, ox + x1, oy + y1, r, Z + h);
    const c = (x, y, r, h) => poly(ringAt(P, move(circ(r, 16), ox + x, oy + y), Z + h));
    const p = (x, y, h) => P(ox + x, oy + y, Z + h);
    const drum = (x, y, r, h, more) => items.push({ b: [ox + x - r, oy + y - r, ox + x + r, oy + y + r], make: (q) => {
      const s = solid(q);
      put(s, prism(P, front, move(circ(r, 20), ox + x, oy + y), move(circ(r - 0.8, 20), ox + x, oy + y), Z, Z + h));
      if (more) mk("path", { class: "nf lo", d: more }, s.g);
    } });
    if (i === 0) { // double bed between two bedside tables, and a wardrobe
      box(4, 12, 32, 33, 5.5, 2, f(6, 14, 12, 21.5, 1.6, 5.5) + f(6, 23.5, 12, 31, 1.6, 5.5) + open([p(16, 12.6, 5.5), p(16, 33, 5.5), p(16, 33, 1)]));
      box(4, 4.5, 10, 10.5, 4, 0.8);
      box(38, 3.4, 65, 11, 12, 0.8, seg(p(51.5, 11, 0.6), p(51.5, 11, 11.4)) + seg(p(50, 11, 5), p(50, 11, 7.4)) + seg(p(53, 11, 5), p(53, 11, 7.4)));
    } else if (i === 1) { // tub, basin and toilet
      box(8, 4, 34, 14, 5, 2, f(10, 5.6, 32, 12.4, 3.2, 5));
      box(40, 4, 49, 12, 6.5, 1.2, c(44.5, 8, 2.6, 6.5));
      box(44, 21, 49, 30, 7.5, 1);
      drum(39, 25.5, 3.8, 4, c(39, 25.5, 2.2, 4));
    } else if (i === 2) { // single bed and a desk
      box(4, 22, 32, 35, 5.5, 2, f(6, 24, 12, 33, 1.6, 5.5) + open([p(16, 22.6, 5.5), p(16, 35, 5.5), p(16, 35, 1)]));
      box(4, 6, 12, 18, 6.5, 0.8, f(5.6, 9, 9.6, 15, 0.8, 6.5));
    } else { // sofa, round table, and the dining table with stools
      mk("path", { class: "nf lo", d: f(5, 8, 36, 40, 5, 0) }, items.floor);
      box(5, 12, 9.5, 36, 9, 1.4);
      box(9.7, 12, 17, 36, 4.6, 1.4, seg(p(10.2, 24, 4.6), p(17, 24, 4.6)) + seg(p(17, 24, 4.6), p(17, 24, 1)));
      drum(27, 24, 5, 3.8);
      drum(49, 13, 2.6, 4);
      drum(61, 13, 2.6, 4);
      box(44, 18, 66, 30, 6.5, 1.4, f(46, 20, 64, 28, 1, 6.5));
      drum(49, 35, 2.6, 4);
      drum(61, 35, 2.6, 4);
    }
  }

  const rooms = ROOMS.map((r, i) => {
    const el = mk("g", {}, g), [x0, y0, x1, y1] = r.at;
    const [a, b] = rings(x0, y0, x1, y1, 0.8, 0.6), s = solid(el);
    put(s, prism(P, front, a, b, 0, FL));
    const items = [], list = r.walls.map(([p, q, u, v, f]) => [p + x0, q + y0, u + x0, v + y0, f]), sils = [s.sil];
    items.floor = el;
    for (const w of list) items.push({ b: w, make: (p) => {
      const d = shell(P, list, w, () => FL, (_x, _y, f) => FL + HI * f);
      for (const k of d.skin) mk("path", { class: "fo", d: k }, p);
      mk("path", { class: "nf lo", d: d.lo }, p);
      sils.push(mk("path", { class: "nf sil", d: d.sil }, p));
      if (w[4] === 0.45) mk("path", { class: "nf lo", d: seg(P(T / 2, w[1], FL + HI * 0.96), P(T / 2, w[3], FL + HI * 0.96)) + seg(P(T / 2, 22, FL + HI * 0.45), P(T / 2, 22, FL + HI * 0.96)) }, p);
    } });
    furnish(i, items, x0, y0);
    for (const it of order(items)) it.make(el);
    return { ...r, el, sils, z: tween(r.rest), last: NaN, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  });

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const r of rooms) {
      const z = tval(r.z, now);
      if (z !== r.last) { r.last = z; r.el.setAttribute("transform", `translate(0 ${(P(0, 0, z)[1] - P(0, 0, 0)[1]).toFixed(2)})`); }
      if (!tdone(r.z, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, FL);
    if (x < -4 || x > W + 4 || y < -4 || y > D + 4) return -1;
    return y < 45 ? (x < 70 ? 0 : 1) : x < 48 ? 2 : 3;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    rooms.forEach((r, i) => {
      // sharing a wall counts one, meeting at the corner two
      const far = (k) => (i === k ? 0 : i + k === 3 ? 2 : 1);
      tset(r.z, a < 0 ? r.rest : [UP, 6, 0][far(a)], now, from < 0 ? 0 : far(from) * stag);
      for (const s of r.sils) s.classList.toggle("hi", i === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : `${rooms[a].m2} m²`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "twobedplan",
  means: "A two-bedroom flat cut into its four rooms: the room under the pointer lifts out of the plan, its neighbours follow a little.",
  rules: [1, 2, 4, 5],
  range: [0, 50, 100],
  tour: [[200, 120], [300, 170], [215, 225], null],
  mount,
});

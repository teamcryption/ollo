/**
 * L-shaped house plan: an open-top house folded round its patio. The corner
 * holds the kitchen, one wing the living and dining rooms, the other the
 * bedroom, and a pool with two loungers lies in the crook. Both wings meet the
 * patio in glass: four openings of three panes each, which stack to one side.
 * The wing nearest the pointer rises and its nearest glass slides open, the
 * others less. At rest one stands half open, bright. The slider is the stagger.
 *
 * The pattern: one of a few along a line (tweens, staggered by distance); the
 * hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, seg, spring, stepS,
  tdone, tset, tval, tween, unproj, disposer, mk, pointer, put, register, solid,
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
// Paint order for boxes {b: [x0, y0, x1, y1]}: a box goes before one that stands nearer on x or on y.
function order(items) {
  const first = (a, b) => a[2] <= b[0] + 0.01 || a[3] <= b[1] + 0.01;
  const left = items.slice(), out = [];
  while (left.length) {
    const i = left.findIndex((a) => left.every((o) => o === a || !first(o.b, a.b) || first(a.b, o.b)));
    out.push(left.splice(Math.max(i, 0), 1)[0]);
  }
  return out;
}
// One open-top area: its walls [x0, y0, x1, y1, share of the height, window], then its furniture, far to near.
function kit(P, front, S) {
  const line = (to, d, cls = "nf lo") => mk("path", { d, class: cls }, to);
  const disc = (x, y, r) => circ(r, 24).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const blob = (pts, r) => poly(hull(pts.flatMap((q) => { const c = P(...q); return circ(r * S, 12).map((e) => [c[0] + e.u, c[1] + e.v]); })));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1) => { const s = solid(p), [m, n] = rings(x0, y0, x1, y1, r, 0.8); put(s, prism(P, front, m, Math.min(x1 - x0, y1 - y0) > 2.2 ? n : null, z0, z1)); return s; };
  const drum = (p, x, y, r, z0, z1) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), r > 2 ? disc(x, y, r - 0.8) : null, z0, z1)); return s; };
  function area(to, walls, Z, HI, fill) {
    const items = [], sils = [];
    for (const w of walls) items.push({ b: w, make: (p) => {
      const d = shell(P, walls, w, () => Z, (_x, _y, f) => Z + HI * f), mx = (w[0] + w[2]) / 2, my = (w[1] + w[3]) / 2, up = Z + HI * 0.95;
      for (const k of d.skin) line(p, k, "fo");
      line(p, d.lo); sils.push(line(p, d.sil, "nf sil"));
      if (w[5]) line(p, (w[2] - w[0] > w[3] - w[1] ? seg(P(w[0], my, up), P(w[2], my, up)) : seg(P(mx, w[1], up), P(mx, w[3], up))) + seg(P(mx, my, Z + HI * w[4]), P(mx, my, up)));
    } });
    const item = (b, make) => items.push({ b, make }); // a piece is a stack of boxes [x0, y0, x1, y1, z0, z1, r]; a round one a stack of drums [r, z0, z1]
    const piece = (parts, more) => item([Math.min(...parts.map((q) => q[0])), Math.min(...parts.map((q) => q[1])), Math.max(...parts.map((q) => q[2])), Math.max(...parts.map((q) => q[3]))], (p) => {
      for (const [x0, y0, x1, y1, z0, z1, r] of parts) box(p, x0, y0, x1, y1, Z + z0, Z + z1, r);
      if (more) more(p);
    });
    const round = (x, y, parts, more) => item([x - parts[0][0], y - parts[0][0], x + parts[0][0], y + parts[0][0]], (p) => {
      for (const [r, z0, z1] of parts) drum(p, x, y, r, Z + z0, Z + z1);
      if (more) more(p);
    });
    const flat = (x0, y0, x1, y1, r, z) => poly(ringAt(P, rrect(x0, y0, x1, y1, r, 4), Z + z));
    fill({ item, piece, round, flat, at: (x, y, z) => P(x, y, Z + z) });
    for (const it of order(items)) it.make(to); return sils;
  }
  return { line, disc, blob, box, drum, area };
}

const FL = 2.6, UP = 30, T = 2.6, HI = 17, W = 122, D = 102, A = 42;
// two wings, each a tray of its own: the long one with the corner, and the bedroom
const WINGS = [
  [[0, 0, W, T, 1], [0, T, T, A + 3, 1], [W - T, T, W, A, 0.35], [T, A, 14, A + 3, 0.5], [26, A, A, A + 3, 0.5], [A, A, A + 3, A + 3, 1], [80, A, 83, A + 3, 1], [W - 3, A, W, A + 3, 1], [80, 18, 83, A, 0.35]],
  [[0, A + 3, T, 56, 1], [0, 56, T, 82, 0.4, 1], [0, 82, T, D, 1], [T, D - T, A, D, 0.25], [A, 70, A + 3, 73, 1], [A, D - 3, A + 3, D, 1]]];
// the openings, in order round the crook: along y or x, from and to on that axis
const DOORS = [{ y: 1, a: 73, b: D - 3, rest: 0 }, { y: 1, a: A + 3, b: 70, rest: 0.15 }, { y: 0, a: A + 3, b: 80, rest: 0.55 }, { y: 0, a: 83, b: W - 3, rest: 0.1 }], FAV = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.82);
  fit(C, [[0, 0, HI + FL + UP], [W + 3, -3, 0], [-3, D + 3, 0], [W + 3, D + 3, -4]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), { line, disc, blob, box, area } = kit(P, front, C.S);
  box(g, -3, -3, W + 3, D + 3, -4, 0, 3);

  const doors = DOORS.map((d) => ({ ...d, w: (d.b - d.a) / 3, open: tween(d.rest), last: NaN, panes: [] }));
  const wings = WINGS.map((walls, n) => {
    const el = mk("g", {}, g);
    n ? box(el, 0, A + 3, A + 3, D, 0, FL, 0.6) : box(el, 0, 0, W, A + 3, 0, FL, 0.6);
    area(el, walls, FL, HI, (to) => { (n ? bedroom : living)(to); glass(to, n); });
    return { el, z: tween(0), last: NaN };
  });
  function living({ piece, round, flat, at }) {
    // kitchen in the corner: units on two walls, a tall fridge, a round table
    piece([[3.4, 14, 11, 38, 0, 8]], (p) => line(p, flat(5, 17, 9.6, 23, 2, 8) + flat(5, 25, 9.6, 31, 2, 8)));
    piece([[3.4, 3.4, 12, 13, 0, 15.5]], (p) => line(p, seg(at(12, 4, 10), at(12, 12.4, 10))));
    piece([[13, 3.4, 40, 11, 0, 8]], (p) => line(p, flat(18, 5, 28, 9.6, 1.4, 8) + seg(at(31, 11, 0.8), at(31, 11, 7.2))));
    round(27, 25, [[6, 0, 6.6]]);
    // living room: sofa on the back wall, a low table
    piece([[50, 3.4, 76, 7, 0, 10, 1.4], [50, 7, 76, 14, 0, 5, 1.4], [50, 3.4, 53, 14, 0, 7, 1.2], [73, 3.4, 76, 14, 0, 7, 1.2]], (p) => line(p, seg(at(63, 7.4, 5), at(63, 14, 5))));
    piece([[55, 20, 71, 28, 0, 4, 1.6]]);
    // dining room: a long table and six stools
    piece([[90, 15, 112, 25, 0, 7, 1.6]]);
    for (const x of [95, 101, 107]) for (const y of [10.5, 29.5]) round(x, y, [[2.3, 0, 4.6]]);
  }
  function bedroom({ piece, flat, at }) { // bed with its head on the left wall
    piece([[3.4, 57, 5.6, 83, 0, 9.5, 0.8], [5.6, 57.6, 32, 82.4, 0, 5, 2]], (p) => line(p, flat(7, 59.4, 13, 69, 1.6, 5) + flat(7, 71, 13, 80.6, 1.6, 5) + open([at(17, 58, 5), at(17, 82.4, 5), at(17, 82.4, 1)])));
    piece([[3.4, 86, 11, 96, 0, 13]], (p) => line(p, seg(at(11, 91, 0.8), at(11, 91, 12.2))));
  }
  // the patio never moves: the pool with its rim and ladder, two loungers
  area(g, [], 0, HI, ({ item, flat, at }) => {
    item([68, 58, 112, 94], (p) => {
      box(p, 66, 58, 114, 94, 0, 1.4, 6);
      line(p, flat(69, 61, 111, 91, 4, 1.4), "");
      line(p, open([at(69.6, 88, -0.6), at(69.6, 65, -0.6), at(72, 63, -0.6), at(109, 63, -0.6)]));
      for (const [x, y] of [[80, 72], [92, 80], [86, 84], [98, 70]]) line(p, open([0, 1, 2, 3, 4].map((i) => at(x + i * 2, y + (i % 2 ? 0.9 : -0.9), 0))));
      for (const y of [73, 78]) line(p, open([at(111, y, -0.6), at(111.4, y, 5), at(113, y, 6), at(114.6, y, 5), at(114.6, y, 0)]), "nf");
    });
    for (const y of [60, 78]) item([50, y, 60, y + 16], (p) => {
      line(p, blob([[51, y + 1, 2], [59, y + 1, 2], [51, y + 14, 2], [59, y + 14, 2]], 1), "sil");
      line(p, blob([[51, y + 4, 2.6], [59, y + 4, 2.6], [51, y - 1, 7], [59, y - 1, 7]], 0.8), "sil");
    });
  });
  // the panes: each on its own track, the last one travelling farthest
  function glass({ item, at }, n) {
    for (const d of doors) if (d.y === n) item(d.y ? [A, d.a, A + 3, d.b] : [d.a, A, d.b, A + 3], (p) => {
      for (let i = 0; i < 3; i++) {
        const k = 2 - i, el = mk("g", {}, p), s = d.a + d.w * i, e = s + d.w, o = A + 0.3 + i * 0.8;
        const Q = (t, z) => (d.y ? at(o + 0.6, t, z) : at(t, o + 0.6, z));
        d.y ? box(el, o, s, o + 0.6, e, FL, FL + HI - 1.4, 0.3) : box(el, s, o, e, o + 0.6, FL, FL + HI - 1.4, 0.3);
        line(el, seg(Q(s + d.w * 0.3, 8), Q(s + d.w * 0.55, 12)) + seg(Q(s + d.w * 0.45, 6), Q(s + d.w * 0.75, 11)));
        d.panes.push({ el, k: i, sil: el.querySelector(".sil") });
      }
    });
  }

  const move = (el, x, y, z) => { const o = P(0, 0, 0), e = P(x, y, z); el.setAttribute("transform", `translate(${(e[0] - o[0]).toFixed(2)} ${(e[1] - o[1]).toFixed(2)})`); };
  const B = register(stage, (_dt, now) => {
    let moving = false;
    const step = (o, tw, draw) => { const v = tval(tw, now); if (v !== o.last) draw(o.last = v); if (!tdone(tw, now)) moving = true; };
    for (const w of wings) step(w, w.z, (z) => move(w.el, 0, 0, z));
    for (const d of doors) step(d, d.open, (v) => { for (const q of d.panes) { const t = -v * q.k * d.w * 0.94; move(q.el, d.y ? 0 : t, d.y ? t : 0, 0); } });
    return moving;
  });
  bag.add(B.unregister);

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : Math.max(act, 0);
    act = a;
    doors.forEach((d, i) => {
      const n = Math.abs(i - from);
      tset(d.open, a < 0 ? d.rest : [1, 0.6, 0.25, 0][n], now, n * stag);
      for (const q of d.panes) q.sil.classList.toggle("hi", i === (a < 0 ? FAV : a));
    });
    wings.forEach((w, n) => { const own = a >= 0 && doors[a].y === n; tset(w.z, a < 0 ? 0 : own ? UP : 5, now, own ? 0 : 2 * stag); });
    read.textContent = a < 0 ? "rest" : `${Math.round(doors[a].w * 2 * 0.94) * 10} cm`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => {
    const [x, y] = unproj(C, p[0], p[1], 0);
    const far = doors.map((d) => { const m = (d.a + d.b) / 2; return d.y ? Math.hypot(x - A, y - m) : Math.hypot(x - m, y - A); });
    setActive(x < -20 || y < -20 || x > W + 20 || y > D + 20 ? -1 : far.indexOf(Math.min(...far)));
  }, leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "lshapedplan",
  means: "An L-shaped house round its pool: the wing nearest the pointer rises and its glass slides open to the patio.",
  rules: [1, 2, 4, 5],
  range: [0, 60, 120],
  tour: [[262, 219], [213, 195], [132, 211], null],
  mount,
});

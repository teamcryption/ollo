/**
 * Clinic floor plan: an open-top clinic on one slab. Along the back stand
 * three exam rooms, each a tray with its own couch and kit; in front are the
 * waiting room, with its rows of chairs and reception desk, and the lab, with
 * a microscope on the bench. The exam room nearest the pointer rises out of
 * the plan and the others come up a little after it. At rest the middle room
 * stands proud, bright. The slider is the stagger.
 *
 * The pattern: one of a few fixed areas (tray); a tween per room, and the hit
 * is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, seg, tdone, tset, tval, tween, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

const W = 140, D = 94, T = 2.6, FL = 3, HI = 17, UP = 38, RD = 42;
const ROOMS = [{ x: 0, m2: 12, rest: 3 }, { x: 47.5, m2: 14, rest: 11 }, { x: 95, m2: 11, rest: 0 }], RW = 45, FAV = 1;
// walls [x0, y0, x1, y1, share of the height]: an exam room's own, then those of the slab
const TRAY = [[0, 0, RW, T, 1], [0, T, T, RD, 1], [RW - T, T, RW, RD, 0.28], [T, RD - T, 26, RD, 0.28], [39, RD - T, RW - T, RD, 0.28]];
const HALL = [[0, 47, T, 58, 0.8], [0, 58, T, 80, 0.4], [0, 80, T, D, 0.8], [82, 47, 82 + T, 66, 0.5], [82, 80, 82 + T, D, 0.5],
  [T, D - T, 34, D, 0.2], [52, D - T, 82, D, 0.2], [82 + T, D - T, W, D, 0.2], [W - T, 47, W, D - T, 0.2]];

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
    const i = left.findIndex((a) => left.every((o) => o === a || !first(o.b, a.b) || first(a.b, o.b)));
    out.push(left.splice(Math.max(i, 0), 1)[0]);
  }
  return out;
}
function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.76);
  fit(C, [[0, 0, HI + FL + UP], [W + 3, -3, 0], [-3, D + 3, 0], [W + 3, D + 3, -5]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (to, d, cls = "nf lo") => mk("path", { d, class: cls }, to);
  const [sr, si] = rings(-3, -3, W + 3, D + 3, 3, 1.4);
  put(solid(g), prism(P, front, sr, si, -5, 0));
  for (const r of ROOMS) line(g, poly(ringAt(P, rrect(r.x + 1, 1, r.x + RW - 1, RD - 1, 1, 3), 0)));
  const disc = (x, y, r) => circ(r, 24).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const ball = (p, r) => { const c = P(...p); return circ(r * C.S, 16).map((q) => [c[0] + q.u, c[1] + q.v]); };

  // one area: its walls and its furniture, painted far to near on a floor at height Z
  function area(to, walls, Z, ox, fill) {
    const items = [], sils = [], list = walls.map(([a, b, c, d, f]) => [a + ox, b, c + ox, d, f]);
    for (const w of list) items.push({ b: w, make: (p) => {
      const d = shell(P, list, w, () => Z, (_x, _y, f) => Z + HI * f);
      for (const k of d.skin) line(p, k, "fo");
      line(p, d.lo);
      sils.push(line(p, d.sil, "nf sil"));
    } });
    // a piece is a stack of parts on one footprint: [x0, y0, x1, y1, z0, z1, r]
    const piece = (parts, more) => {
      const b = [Math.min(...parts.map((q) => q[0])) + ox, Math.min(...parts.map((q) => q[1])), Math.max(...parts.map((q) => q[2])) + ox, Math.max(...parts.map((q) => q[3]))];
      items.push({ b, make: (p) => {
        for (const [x0, y0, x1, y1, z0, z1, r = 1] of parts) { const [m, n] = rings(x0 + ox, y0, x1 + ox, y1, r, 0.8); put(solid(p), prism(P, front, m, n, Z + z0, Z + z1)); }
        if (more) more(p);
      } });
    };
    const round = (x, y, parts, more) => {
      items.push({ b: [x + ox - parts[0][0], y - parts[0][0], x + ox + parts[0][0], y + parts[0][0]], make: (p) => {
        for (const [r, z0, z1] of parts) put(solid(p), prism(P, front, disc(x + ox, y, r), r > 2 ? disc(x + ox, y, r - 0.8) : null, Z + z0, Z + z1));
        if (more) more(p);
      } });
    };
    fill({ piece, round, at: (x, y, z) => P(x + ox, y, Z + z), up: (x, y, z) => [x + ox, y, Z + z] });
    for (const it of order(items)) it.make(to);
    return sils;
  }

  // the scanner: a tall rounded slab with a round opening, standing across the couch's head
  function scanner(piece, at) {
    const hole = (r) => poly(circ(r, 28).map((q) => at(10.9, 21.5 + q.u, 11.5 + q.v))), slab = (x) => rrect(9.5, 0, 33.5, 23, 7, 5).map((q) => at(x, q.u, q.v));
    piece([[5, 9.5, 10.9, 33.5, 0, 1]], (p) => {
      line(p, poly(hull(slab(5).concat(slab(10.9)))), "sil");
      line(p, poly(slab(10.9)) + hole(8.6));
      line(p, hole(7), "");
    });
  }
  const rooms = ROOMS.map((r, i) => {
    const el = mk("g", {}, g), s = solid(el), [a, b] = rings(r.x, 0, r.x + RW, RD, 0.8, 0.6);
    put(s, prism(P, front, a, b, 0, FL));
    const sils = area(el, TRAY, FL, r.x, ({ piece, round, at }) => {
      if (i === 0) { // couch along the wall with its head raised, a stool
        piece([[6, 9, 14, 30, 0, 4], [4.5, 7, 16, 33, 4, 7, 2], [4.5, 7, 16, 15, 7, 10.5, 2]], (p) => line(p, seg(at(5, 22, 7), at(15.6, 22, 7))));
        round(24, 22, [[3.4, 0, 1], [1.2, 1, 4], [3.6, 4, 6]]);
        piece([[26, 4, 41, 11, 0, 8]], (p) => line(p, seg(at(33.5, 11, 0.8), at(33.5, 11, 7.4))));
      } else if (i === 1) { // the scanner: a ring the couch slides into
        piece([[14, 18, 36, 25, 0, 4], [11, 16, 41, 27, 4, 7, 2]], (p) => line(p, poly(ringAt(P, rrect(r.x + 32, 17.6, r.x + 39, 25.4, 1.6, 4), FL + 7))));
        scanner(piece, at);
      } else { // couch across the back wall, trolley and a lamp on a stand
        piece([[8, 6, 30, 13, 0, 4], [5, 4.5, 34, 15, 4, 7, 2], [5, 4.5, 13, 15, 7, 10.5, 2]]);
        piece([[6, 24, 17, 33, 1, 8]], (p) => line(p, seg(at(6.6, 33, 4.5), at(16.6, 33, 4.5))));
        round(38, 10, [[3, 0, 1.4], [0.8, 1.4, 17], [4, 17, 19.4]]);
      }
    });
    return { ...r, el, sils: [s.sil, ...sils], z: tween(r.rest), last: NaN };
  });

  // the front row never moves: waiting room and lab
  const still = mk("g", {}, g);
  area(still, HALL, 0, 0, ({ piece, round, at, up }) => {
    for (let k = 0; k < 4; k++) piece([[8 + k * 9, 49, 16 + k * 9, 51.4, 0, 12], [8 + k * 9, 51.6, 16 + k * 9, 58, 2.6, 5, 1.4]]);
    for (let k = 0; k < 2; k++) piece([[4, 66 + k * 9, 6.4, 74 + k * 9, 0, 12], [6.6, 66 + k * 9, 13, 74 + k * 9, 2.6, 5, 1.4]]);
    round(27, 73, [[6, 0, 4]]);
    // reception: a long counter with a raised front, a screen and a chair behind it
    piece([[56, 62, 64, 86, 0, 8], [54, 60.5, 57, 87.5, 0, 12]], (p) => { for (const y of [66, 72, 78, 84]) line(p, seg(at(64, y, 1), at(64, y, 7.4))); });
    round(73, 73, [[3.8, 0, 1], [1.2, 1, 4], [4, 4, 6.4]]);
    // the lab: a bench with flasks, an island with a large microscope, a fridge
    piece([[88, 49, 98, 58, 0, 17]], (p) => line(p, seg(at(88.8, 58, 11), at(97.4, 58, 11)) + seg(at(96, 58, 4), at(96, 58, 9))));
    piece([[99, 49, 134, 58, 0, 8]], (p) => { for (const x of [110.6, 122.3]) line(p, seg(at(x, 58, 0.8), at(x, 58, 7.4))); });
    for (const x of [106, 115, 124]) round(x, 53.5, [[2, 8, 9]], (p) => line(p, poly(hull(ringAt(P, disc(x, 53.5, 3), 8).concat(ringAt(P, disc(x, 53.5, 1), 13), ringAt(P, disc(x, 53.5, 1), 16)))), ""));
    piece([[96, 72, 128, 84, 0, 8]], (p) => {
      const base = rings(103, 74.5, 113, 82, 1.6, 0.8), pill = (a, b, r) => line(p, poly(hull(ball(up(...a), r).concat(ball(up(...b), r)))), "sil");
      put(solid(p), prism(P, front, base[0], base[1], 8, 10));
      pill([105, 78, 11], [105, 78, 20], 1.5);
      pill([105, 78, 20], [110, 78, 20], 1.5);
      put(solid(p), prism(P, front, ...rings(106.5, 75.5, 113, 80.5, 0.8, 0.6), 13, 14));
      pill([110.5, 78, 17], [106, 78, 26], 1.9);
      put(solid(p), prism(P, front, disc(121, 78, 4.2), disc(121, 78, 3), 8, 13));
    });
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

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : Math.max(act, 0);
    act = a;
    rooms.forEach((r, i) => {
      const d = Math.abs(i - from);
      tset(r.z, a < 0 ? r.rest : [UP, 12, 2][d], now, d * stag);
      for (const s of r.sils) s.classList.toggle("hi", i === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : `${rooms[a].m2} m²`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(clamp(Math.floor(unproj(C, p[0], p[1], FL)[0] / 47.5), 0, 2)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "clinicplan",
  means: "A clinic seen from above its walls: the exam room nearest the pointer rises out of the plan, the others follow a little.",
  rules: [1, 2, 4, 5],
  range: [0, 60, 120],
  tour: [[200, 120], [265, 160], [330, 190], null],
  mount,
});

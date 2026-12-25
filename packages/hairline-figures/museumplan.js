/**
 * Museum plan: an open-top museum with its galleries in an enfilade round a
 * round, columned hall, and a portico with steps at the way in. Each gallery is
 * a tray of floor and two walls, a doorway to the next, and one large exhibit.
 * The gallery under the pointer lifts out of the plan and the rest follow in
 * turn round the ring, each lower than the last. At rest every room is home,
 * the corner gallery bright. The slider is the stagger.
 *
 * The pattern: one of many round a ring, a discrete choice; the hit is on the
 * floor's plane, by cell.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, r2, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const A = 46, GAP = 2, PIT = A + GAP, W = 3 * A + 2 * GAP, H = 15, T = 2.5, LIFTS = [26, 12, 5, 2], FAV = 2;
// the visitor's way round the hall, from the portico: [column, row]
const ROUTE = [[0, 2], [0, 1], [0, 0], [1, 0], [2, 0], [2, 1], [2, 2]];
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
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
const round = (pts, r) => fillet(pts, pts.map(() => r), 4);
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[0, 0, H + 22], [W, 0, 0], [0, W, 0], [W, W, -6], [W, 0, -6], [60, W + 22, -6]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (b, r, z0, z1, o) => { const s = solid(o); put(s, extrude(P, round(b.length === 4 && !b[0].length ? rect(...b) : b, r), z0, z1)); return s; };
  const drum = (x, y, r, z0, z1, o) => { const s = solid(o); put(s, prism(P, front, disc(x, y, r), r > 2 ? disc(x, y, r - 0.9) : null, z0, z1)); return s; };
  // a turned form: the hull of stacked rings, [radius, z], taken pair by pair
  const turned = (x, y, p, o) => { for (let i = 1; i < p.length; i++) mk("path", { class: "sil", d: poly(hull([p[i - 1], p[i]].flatMap(([r, z]) => circ(r, 24).map((q) => P(x + q.u, y + q.v, z))))) }, o); };
  const lines = (d, o) => mk("path", { class: "nf lo", d }, o);
  const frameX = (y, x0, z0, x1, z1) => poly([P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)]);
  const frameY = (x, y0, z0, y1, z1) => poly([P(x, y0, z0), P(x, y1, z0), P(x, y1, z1), P(x, y0, z1)]);

  const exhibits = [
    (x, y, o) => { // a great amphora
      block([x + 15, y + 15, x + 31, y + 31], 1.2, 2, 8, o);
      turned(x + 23, y + 23, [[3, 8], [8, 18], [8, 21]], o); turned(x + 23, y + 23, [[8, 21], [3, 27], [3, 30], [4.6, 31.5]], o);
    },
    (x, y, o) => { // two glass cases side by side, each with a small dish in it
      for (const d of [8, 27]) { block([x + 16, y + d, x + 28, y + d + 13], 1, 2, 9, o); block([x + 16, y + d, x + 28, y + d + 13], 1, 9, 18, o); lines(poly(circ(3.4, 20).map((q) => P(x + 22 + q.u, y + d + 6.5 + q.v, 11))), o); }
    },
    (x, y, o) => { // three columns from a temple, one broken short, under a length of beam
      block([x + 8, y + 14, x + 40, y + 28], 1, 2, 5, o);
      for (const [d, h] of [[13, 26], [24, 26], [35, 15]]) { drum(x + d, y + 21, 3.1, 5, h, o); lines(seg(P(x + d + 0.2, y + 24, 6), P(x + d + 0.2, y + 24, h - 1)) + seg(P(x + d + 2.2, y + 23, 6), P(x + d + 2.2, y + 23, h - 1)), o); }
      block([x + 8, y + 16.5, x + 29, y + 25.5], 0.8, 26, 30.5, o);
    },
    (x, y, o) => { // a wall of paintings and a bench before them
      lines(frameX(y + T, x + 6, 5, x + 18, 13.5) + frameX(y + T, x + 7.4, 6.2, x + 16.6, 12.3) + frameX(y + T, x + 22, 5, x + 41, 13.5) + frameX(y + T, x + 23.4, 6.2, x + 39.6, 12.3), o);
      for (const d of [14, 31]) block([x + d, y + 26, x + d + 2, y + 33], 0.5, 2, 5, o);
      block([x + 11, y + 25, x + 36, y + 34], 1.6, 5, 7, o);
    },
    (x, y, o) => { // a ball held in a ring, on a drum
      drum(x + 24, y + 23, 10, 2, 6, o); turned(x + 24, y + 23, [[2, 6], [2, 11]], o);
      const c = P(x + 24, y + 23, 19), R = 8.5 * 1.75;
      mk("path", { class: "sil", d: poly(circ(R, 40).map((q) => [c[0] + q.u, c[1] + q.v])) }, o);
      lines(open(circ(8.5, 40).filter((q) => q.u + q.v > -0.5).sort((p, q) => p.u - p.v - q.u + q.v).map((q) => P(x + 24 + q.u, y + 23 + q.v, 19))), o);
    },
    (x, y, o) => { // a stepped pyramid, the model of a tomb
      for (let i = 0; i < 5; i++) block([x + 8 + i * 3.4, y + 8 + i * 3.4, x + 40 - i * 3.4, y + 40 - i * 3.4], 0.8, 2 + i * 4, 6 + i * 4, o);
    },
    (x, y, o) => { // an obelisk
      block([x + 13, y + 13, x + 33, y + 33], 1, 2, 6, o);
      const sq = (r, z) => rect(x + 23 - r, y + 23 - r, x + 23 + r, y + 23 + r).map((p) => P(p[0], p[1], z));
      mk("path", { class: "sil", d: poly(hull(sq(5.4, 6).concat(sq(3.4, 34), sq(0.3, 39)))) }, o);
      lines(open([sq(3.4, 34)[1], sq(3.4, 34)[2], sq(3.4, 34)[3]]) + seg(sq(3.4, 34)[2], sq(0.3, 39)[2]), o);
    },
  ];

  // the ground plate that keeps the plan's outline when a room is away
  block([-3, -3, W + 3, W + 3], 3, -6, 0, g);
  const rooms = ROUTE.map(([i, j], k) => ({ k, i, j, z: tween(0), last: NaN }));
  const cells = [...rooms, { i: 1, j: 1, hall: 1 }, { i: 1, j: 2, porch: 1 }].sort((p, q) => p.i + p.j - q.i - q.j);
  for (const c of cells) {
    const x = c.i * PIT, y = c.j * PIT, o = mk("g", {}, g);
    if (c.hall) {
      // the round hall: a drum with its inside open to the sky, and a ring of columns standing in it
      const cx = x + A / 2, cy = y + A / 2, h = 17, ri = 20;
      drum(cx, cy, A / 2, 0, h, o);
      const rim = circ(ri, 64), p0 = P(cx, cy, h), p1 = P(cx, cy, 0), dy = p1[1] - p0[1], rx = ri * 1.6;
      const inside = ([a, b]) => ((a - p0[0]) / rx) ** 2 + ((b - p0[1]) / (rx / 2)) ** 2 < 1;
      mk("path", { class: "lo", d: poly(rim.map((q) => P(cx + q.u, cy + q.v, h))) }, o);
      const floor = circ(ri, 96).map((q) => P(cx + q.u, cy + q.v, 0)).filter(inside).sort((a, b) => a[0] - b[0]);
      if (dy < rx && floor.length) lines(open(floor), o);
      for (const a of [195, 225, 255]) { const u = cx + 14 * Math.cos(a * Math.PI / 180), v = cy + 14 * Math.sin(a * Math.PI / 180); drum(u, v, 1.9, 4, h + 3, o); }
      for (const a of [165, 285]) { const u = cx + 14 * Math.cos(a * Math.PI / 180), v = cy + 14 * Math.sin(a * Math.PI / 180); drum(u, v, 1.9, 9, h + 3, o); }
      continue;
    }
    if (c.porch) {
      // the portico: steps down to the street, four columns, and a pediment over them
      block([x, y, x + A, y + A], 1, 0, 3, o);
      block([x + 4, W, x + A - 4, W + 20], 1, -6, -3, o); block([x + 4, W, x + A - 4, W + 13], 1, -3, 0, o); block([x + 4, W - 2, x + A - 4, W + 6], 1, 0, 3, o);
      block([x + 4, y + 12, x + A - 4, y + 30], 1, 3, 20, o);
      for (const d of [8, 18, 28, 38]) drum(x + d, W - 3, 2.2, 3, 20, o);
      block([x + 3, y + 10, x + A - 3, W + 1], 0.8, 20, 23, o);
      const gab = (v) => [P(x + 3, v, 23), P(x + A / 2, v, 32), P(x + A - 3, v, 23)];
      mk("path", { class: "sil", d: poly(hull(gab(y + 10).concat(gab(W + 1)))) }, o);
      lines(open(gab(W + 1)) + poly([P(x + 10, W + 1, 24.2), P(x + A / 2, W + 1, 29.4), P(x + A - 10, W + 1, 24.2)]), o);
      continue;
    }
    c.el = o;
    block([x, y, x + A, y + A], 1, 0, 2, o);
    c.hi = block([[x, y], [x + A, y], [x + A, y + T], [x + T, y + T], [x + T, y + A], [x, y + A]], 0.6, 0, H, o);
    if (c.j > 0) lines(frameX(y + T, x + 30, 2, x + 40, 12), o);
    if (c.i > 0 && c.k > 2) lines(frameY(x + T, y + 30, 2, y + 40, 12), o);
    exhibits[c.k](x, y, o);
  }

  const O = P(0, 0, 0);
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const s of rooms) {
      const z = tval(s.z, now);
      if (!tdone(s.z, now)) m = true;
      if (z === s.last) continue;
      s.last = z;
      s.el.setAttribute("transform", `translate(0 ${r2(P(0, 0, z)[1] - O[1])})`);
    }
    return m;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 2);
    if (x < -16 || y < -16 || x > W + 8 || y > W + 8) return -1;
    const d = (s) => Math.hypot(x - s.i * PIT - A / 2, y - s.j * PIT - A / 2);
    return rooms.reduce((p, q) => (d(q) < d(p) ? q : p)).k;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const s of rooms) {
      const d = Math.abs(s.k - from);
      tset(s.z, a < 0 ? 0 : LIFTS[d] || 0, now, from < 0 ? 0 : d * stag);
      s.hi.sil.classList.toggle("hi", s.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : "room " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "museumplan",
  means: "An open-top museum round a circular hall: the gallery under the pointer lifts out, and the next rooms follow in turn.",
  rules: [1, 2, 5, 6],
  range: [0, 50, 100],
  tour: [[200, 129], [319, 188], [81, 188], null],
  mount,
});

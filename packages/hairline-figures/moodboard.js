/**
 * Mood board: a rolling studio board with eight different samples pinned to
 * it: a landscape photo, pinked fabric, a paint strip, a round tile, striped
 * cloth, a paint chip, a leaf and a colour ring. The pointer sweeps along the
 * board: every sample up to it comes off the face on its pin, the nearest
 * furthest, staggered from the pointer. At rest the samples sit unevenly
 * proud, the fabric out and bright. The slider is the stagger.
 *
 * The pattern: one of many on a face (deposit boxes). The pick compares the
 * pointer with the samples' middles on the board, which never move.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 124, Z0 = 17, Z1 = 88, Y = 5, OUT = 30, FAV = 1;
const rect = (x0, z0, x1, z1, r = 1.2) => rrect(x0, z0, x1, z1, r, 4).map((q) => [q.u, q.v]);
const disc = (x, z, r, n = 40) => circ(r, n).map((q) => [x + q.u, z + q.v]);
// cloth with pinked (zigzag) edges
function pinked(x0, z0, x1, z1, n, m) {
  const p = [], t = 1.5, e = (ax, az, bx, bz, k, nx, nz) => { for (let i = 0; i < k * 2; i++) { const f = i / (k * 2), o = i % 2 ? t : 0; p.push([ax + (bx - ax) * f + nx * o, az + (bz - az) * f + nz * o]); } };
  e(x0, z0, x1, z0, n, 0, -1); e(x1, z0, x1, z1, m, 1, 0); e(x1, z1, x0, z1, n, 0, 1); e(x0, z1, x0, z0, m, -1, 0);
  return p;
}
const leaf = [];
for (let i = 0; i <= 14; i++) leaf.push([108 + 8.5 * Math.sin((Math.PI * i) / 14), 25 + (i / 14) * 28]);
for (let i = 13; i > 0; i--) leaf.push([108 - 8.5 * Math.sin((Math.PI * i) / 14), 25 + (i / 14) * 28]);
const H = (z, a, b) => [[a, z], [b, z]], V = (x, a, b) => [[x, a], [x, b]];
// each sample: its outline, its marks as open lines, its middle, its rest lift
const ITEMS = [
  { o: rect(8, 53, 42, 81), m: [[[11, 59], [20, 70], [26, 63], [31, 68], [39, 59]], disc(33, 75, 2.6, 16), H(57, 11, 39)], c: [25, 67], z: 2 },
  { o: pinked(49, 48, 77, 80, 7, 8), m: [53, 58, 63, 68, 73].map((x) => V(x, 49, 79)).concat([53, 58.5, 64, 69.5, 75].map((z) => H(z, 50, 76))), c: [63, 64], z: 13 },
  { o: rect(84, 46, 97, 82, 2), m: [55, 64, 73].map((z) => H(z, 84.6, 96.4)), c: [90, 64], z: 4 },
  { o: disc(111, 70, 10.5), m: [disc(111, 70, 7.6), disc(111, 70, 2.6, 20)], c: [111, 70], z: 1.6 },
  { o: rect(9, 24, 25, 47), m: [H(31, 9.6, 24.4), H(27.6, 12, 20)], c: [17, 36], z: 5 },
  { o: rect(32, 23, 60, 42, 0.8), m: [37, 40, 46, 49, 55].map((x) => V(x, 23.6, 41.4)), c: [46, 33], z: 1.6 },
  { o: disc(78, 32, 10), m: [disc(78, 32, 4.4, 24)].concat([0, 1, 2, 3, 4, 5].map((k) => { const a = (k * Math.PI) / 3 + 0.3; return [[78 + 4.4 * Math.cos(a), 32 + 4.4 * Math.sin(a)], [78 + 9.6 * Math.cos(a), 32 + 9.6 * Math.sin(a)]]; })), c: [78, 32], z: 7 },
  { o: leaf, m: [V(108, 22, 50)].concat([32, 38, 44].flatMap((z) => [[[108, z - 3], [112.5, z + 1]], [[108, z - 3], [103.5, z + 1]]])), c: [108, 38], z: 2.4 },
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[0, 0, Z1], [W, 0, 0], [W, 22, 0], [12, 24, 0], [8, Y + OUT, 50], [W, Y, Z1]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };

  // the stand: two feet on casters, a tie bar, two posts, then the framed board
  for (const x of [14, W - 14]) {
    for (const y of [-14, 22]) put(solid(g), prism(P, front, circ(2.6, 20).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), null, 0, 4));
    box(x - 3, -18, x + 3, 26, 2.6, 0.8, 4, 7.5);
  }
  box(17, 0.8, W - 17, 4, 1, 0.5, 9, 12);
  for (const x of [14, W - 14]) box(x - 2, 0.5, x + 2, 4.5, 1, 0.5, 7.5, Z0 + 1);
  box(0, 0, W, Y, 2, 1, Z0, Z1);
  mk("path", { class: "nf lo", d: poly(rect(3, Z0 + 3, W - 3, Z1 - 3, 1.4).map(([x, z]) => P(x, Y, z))) }, g);

  // left to right, bottom to top: a sample is only ever hidden by one to its right or above it
  const els = ITEMS.map((it, i) => ({ ...it, i, tw: tween(it.z), last: NaN }));
  for (const e of [...els].sort((a, b) => a.c[0] - a.c[1] * 0.5 - (b.c[0] - b.c[1] * 0.5))) {
    e.g = mk("g", {}, g);
    e.pin = mk("path", { class: "nf dash" }, e.g);
    e.sil = mk("path", { class: "sil" }, e.g);
    e.face = mk("path", { class: "nf lo" }, e.g);
  }
  function draw(e, s) {
    const y = Y + s, f = ([x, z]) => P(x, y, z);
    const top = e.c[1] + (e.i === 3 || e.i === 6 ? 8 : 10);
    e.pin.setAttribute("d", s > 3 ? seg(P(e.c[0], Y, top), P(e.c[0], y, top)) : "");
    // pinked cloth is thin; the rest are the hull of a face and its back
    e.sil.setAttribute("d", e.i === 1 ? poly(e.o.map(f)) : poly(hull(e.o.map(f).concat(e.o.map(([x, z]) => P(x, y - 1.4, z))))));
    e.face.setAttribute("d", (e.i === 1 ? "" : poly(e.o.map(f))) + e.m.map((l) => open(l.map(f))).join(""));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const e of els) {
      const s = tval(e.tw, now);
      if (s !== e.last) { draw(e, s); e.last = s; }
      if (!tdone(e.tw, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  /** The pointer read on the board's face plane, which never moves. */
  function hit([sx, sy]) {
    const c = Math.SQRT1_2, zf = Math.sqrt(1 - C.k * C.k), x = ((sx - C.ox) / C.S + Y * c) / c, z = ((x + Y) * c * C.k - (sy - C.oy) / C.S) / zf;
    if (x < -14 || x > W + 8 || z < 4 || z > Z1 + 8) return -1;
    let b = -1, bd = Infinity;
    els.forEach((e) => { const d = Math.hypot(x - e.c[0], z - e.c[1]); if (d < bd) { bd = d; b = e.i; } });
    return b;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = els[a >= 0 ? a : act >= 0 ? act : FAV], at = els[a];
    act = a;
    let n = 0;
    for (const e of els) {
      const off = a >= 0 && (e.i === a || e.c[0] <= at.c[0] + 2), d = Math.hypot(e.c[0] - from.c[0], e.c[1] - from.c[1]) / 24;
      if (off) n++;
      tset(e.tw, a < 0 ? e.z : e.i === a ? OUT : off ? Math.max(9, 22 - d * 4) : 1.6, now, act === -1 && e.last !== e.last ? 0 : d * stag);
      e.sil.classList.toggle("hi", e.i === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : n + (n === 1 ? " sample" : " samples");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "moodboard",
  means: "A rolling mood board of fabric, paint, tile and leaf samples: every sample up to the pointer lifts off the board on its pin.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[120, 124], [257, 147], [300, 157], null],
  mount,
});

/**
 * Supermarket plan: an open-top store with the glass-door fridges down one far
 * wall, the fresh counter along the other, five long aisles of shelving and a
 * checkout at the foot of each. The aisle under the pointer rises to its full
 * height, shelves and goods with it, and the others step down away from it,
 * staggered. At rest the aisles slope to one tall bright run. The slider is
 * the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is on a fixed
 * plane low over the floor, by the aisle's x.
 */
const {
  Cam, fillet, fit, open, poly, proj, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 152, D = 128, T = 4, HF = 27, HN = 5, N = 5, X0 = 35, STEP = 23, SW = 9, YA = 32, YB = 88, TIER = 8;
const REST = [26, 17, 9, 5, 9], FAV = 0, DROP = [33, 12, 6, 4, 4];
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
  const C = Cam(45, 0.5, 1.84);
  fit(C, [[0, 0, HF], [W, 0, HF], [0, D, HF], [W, D, -5], [W, 0, -5], [0, D, -5]], 200, 166);
  const P = proj(C), g = mk("g", {}, svg);
  const block = (pts, r, z0, z1) => { const s = solid(g); put(s, extrude(P, round(pts, r), z0, z1)); return s; };
  const lines = (d, parent = g) => mk("path", { class: "nf lo", d }, parent);

  // the floor and the two tall far walls
  block(rect(0, 0, W, D), 3, -5, 0);
  block([[0, 0], [W, 0], [W, T], [T, T], [T, D], [0, D]], 0.8, 0, HF);

  // the fresh counter on the far right wall: a deep base, and a glass front curving back over the trays
  const prof = [[25, 0], [25, 8], [22.5, 14], [18, 17.5], [12, 18.5], [8, 18.5]], at = (x, q) => P(x, q[0], q[1]);
  const L = 40, R = 146;
  mk("path", { class: "sil", d: poly([...prof.map((q) => at(L, q)), P(L, 8, 18.5), P(R, 8, 18.5), P(R, 8, 0), P(R, 25, 0)]) }, g);
  let d = open([...prof].reverse().map((q) => at(R, q))) + open([P(L, 25, 8), P(R, 25, 8)]) + open([P(L, 12, 18.5), P(R, 12, 18.5)]);
  for (let x = L + 21.2; x < R - 5; x += 21.2) d += open(prof.slice(1, 5).map((q) => at(x, q)));
  lines(d);

  // the fridges on the far left wall: one tall cabinet, a glass door and its handle per bay
  block(rect(T, 24, 15, 118), 1.2, 0, 23);
  d = "";
  for (let y = 26; y < 110; y += 18.2) {
    d += poly(fillet([[y, 3], [y + 15.6, 3], [y + 15.6, 20], [y, 20]], [1.4, 1.4, 1.4, 1.4]).map((q) => P(15, q[0], q[1])));
    d += seg(P(15, y + 3, 8), P(15, y + 3, 15)) + seg(P(15, y + 5.5, 11.5), P(15, y + 14, 11.5));
  }
  lines(d);

  // the aisles, far to near, each with the checkout at its foot
  const aisles = [];
  for (let k = 0; k < N; k++) {
    const x = X0 + k * STEP, el = solid(g);
    aisles.push({ k, x, el, goods: lines("", el.g), ring: round(rect(x, YA, x + SW, YB), 1.4), z: tween(REST[k]), last: NaN });
  }
  for (let k = 0; k < N; k++) {
    const x = X0 + k * STEP;
    block(rect(x, 100, x + 8, 120), 1.4, 0, 7);
    lines(poly(round(rect(x + 1.8, 102, x + 6.2, 112), 0.8).map((p) => P(p[0], p[1], 7))));
    // the lane's light on its post
    mk("path", { class: "nf sil", d: seg(P(x + 4, 116, 7), P(x + 4, 116, 15)) }, g);
    block(rect(x + 1.4, 113.6, x + 6.6, 118.4), 2, 15, 19);
  }

  function draw(s, h) {
    if (h === s.last) return;
    s.last = h;
    const X = s.x + SW;
    put(s.el, extrude(P, s.ring, 0, h));
    let q = "";
    for (let i = 1; i * TIER <= h + 0.01; i++) {
      // a shelf, with packs and bottles standing on it by turns; the top shelf first, as the run comes up
      const z = h - i * TIER + 0.8, p = (a, t) => P(X, YA + a, z + t);
      q += poly([p(2, 0), p(54, 0), p(54, TIER - 1.6), p(2, TIER - 1.6)]);
      for (let a = 4; a < 50; a += 8) {
        if ((i + s.k + (a > 26 ? 1 : 0)) % 2) q += open([p(a, 0), p(a, 4.6), p(a + 5.6, 4.6), p(a + 5.6, 0)]);
        else q += open([p(a, 0), p(a, 2.6), p(a + 1.6, 5.2), p(a + 3, 5.2), p(a + 4.6, 2.6), p(a + 4.6, 0)]);
      }
    }
    s.goods.setAttribute("d", q);
  }

  // the near walls, cut low, with the way in left open
  block([[W - T, T], [W, T], [W, D], [118, D], [118, D - T], [W - T, D - T]], 0.8, 0, HN);
  block(rect(T, D - T, 30, D), 0.8, 0, HN);

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const s of aisles) { draw(s, tval(s.z, now)); if (!tdone(s.z, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 8);
    if (x < -8 || x > W + 14 || y < -8 || y > D + 12) return -1;
    return Math.max(0, Math.min(N - 1, Math.round((x - X0 - SW / 2) / STEP)));
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const s of aisles) {
      tset(s.z, a < 0 ? REST[s.k] : DROP[Math.abs(s.k - a)], now, from < 0 ? 0 : Math.abs(s.k - from) * stag);
      s.el.sil.classList.toggle("hi", s.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : "aisle " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "supermarketplan",
  means: "An open-top supermarket plan: the aisle under the pointer rises full height, and the others step down from it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[217, 174], [277, 204], [158, 145], null],
  mount,
});

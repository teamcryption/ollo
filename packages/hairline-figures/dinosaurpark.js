/**
 * Dinosaur park: a long-necked dinosaur and a three-horned one among ferns,
 * in a paddock with a tall wire fence. The long neck swings round to the
 * pointer and reaches lower the farther off it is, while the tail swings the
 * other way. At rest the neck, bright, is held high. The slider is how low it
 * reaches.
 *
 * The pattern: a continuous aim on springs along a chain; the hit is on the
 * ground, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
/** Chains of balls [x, y, z, r], each joined to the next: the outline of a soft body. */
function chains(P, S, list, cut = 0) {
  const ball = (c) => { const q = P(c[0], c[1], c[2]), r = Math.max(0.1, c[3] * S - cut); return Array.from({ length: 20 }, (_, i) => [q[0] + r * Math.cos(i * Math.PI / 10), q[1] + r * Math.sin(i * Math.PI / 10)]); };
  return list.map((ch) => ch.length < 2 ? poly(hull(ball(ch[0]))) : ch.slice(1).map((b, i) => poly(hull(ball(ch[i]).concat(ball(b))))).join("")).join("");
}
/** A soft body: its strokes first, then its fill over them, so only the outer line is left. */
function soft(parent) {
  const sil = mk("path", { class: "sil" }, parent), fo = mk("path", { class: "fo" }, parent), mark = mk("path", { class: "nf lo" }, parent);
  return { sil, dress(P, S, list, d = "") { sil.setAttribute("d", chains(P, S, list)); fo.setAttribute("d", chains(P, S, list, 0.7)); mark.setAttribute("d", d); } };
}
/** A local frame: f forward, s to the side, h up, turned by deg and scaled by k. */
const frame = (x, y, z, deg, k = 1) => { const c = Math.cos(rad(deg)), s = Math.sin(rad(deg)); return (f, q, h, r = 0) => [x + k * (f * c - q * s), y + k * (f * s + q * c), z + k * h, k * r]; };

const W = 118, D = 104, FH = 46, ROOT = [62, 44], TURN = -24, REST = [-4, 0.08];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const S = 1.78, C = Cam(45, 0.5, S);
  fit(C, [[0, D, -6], [W, 0, -6], [W, D, -6], [0, 0, FH + 8], [78, 34, 98]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls = "nf") => mk("path", { d, class: cls }, g);
  { const [r, i] = rings(0, 0, W, D, 10, 2.4); put(solid(g), prism(P, front, r, i, -6, 0)); }
  // the fence round the two far sides: wires first, then posts with tops leaning in
  const wires = [8, 17, 26, 35, 44].map((z) => open([P(5, D - 6, z), P(5, 5, z), P(W - 6, 5, z)])).join("");
  line(wires + open([P(9, D - 6, FH + 6), P(9, 9, FH + 6), P(W - 6, 9, FH + 6)]), "nf lo");
  const posts = [[5, 5], [5, 30], [5, 56], [5, 80], [5, D - 6], [33, 5], [60, 5], [86, 5], [W - 6, 5]];
  for (const [x, y] of posts) soft(g).dress(P, S, [[[x, y, 1, 1.9], [x, y, FH, 1.7], [x + (x === 5 ? 4 : 0), y + (y === 5 ? 4 : 0), FH + 7, 1.3]]]);

  /** A fern: fronds arching out of one crown, the far ones first. */
  function fern(x, y, z, r, n) {
    const fr = Array.from({ length: n }, (_, i) => (i + 0.5) / n * 360).sort((a, b) => Math.sin(rad(a + 45)) - Math.sin(rad(b + 45)));
    for (const a of fr) {
      const c = Math.cos(rad(a)), s = Math.sin(rad(a)), L = [], R = [], M = [];
      for (let i = 0; i <= 10; i++) { const t = i / 10, d = r * t, h = z + r * (1.5 * t - 1.35 * t * t), w = r * 0.17 * Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.06)); L.push(P(x + c * d - s * w, y + s * d + c * w, h)); R.unshift(P(x + c * d + s * w, y + s * d - c * w, h)); if (i < 9) M.push(P(x + c * d, y + s * d, h)); }
      line(poly(L.concat(R)), ""); line(open(M), "nf lo");
    }
  }
  soft(g).dress(P, S, [[[98, 18, 1, 3.6], [98, 18, 22, 2.6]]], [6, 11, 16].map((z) => seg(P(96.4, 20, z), P(100, 18.6, z))).join(""));
  fern(98, 18, 22, 17, 9);
  fern(20, 24, 0, 15, 7);

  const body = soft(g);
  // the three-horned one, grazing in front
  const herd = mk("g", {}, g), tri = soft(herd), frill = mk("path", { class: "sil" }, herd), face = soft(herd);
  function drawTri(deg) {
  const T = frame(46, 86, 0, deg, 0.95), t = (f, s, h) => P(...T(f, s, h)), leg = (f, s) => [T(f, s, 11, 3.8), T(f, s, 3.4, 3.2)];
  tri.dress(P, S, [leg(-12, -5), leg(7, -5), leg(-12, 5), leg(7, 5), [T(-11, 0, 16, 9), T(5, 0, 15.5, 8.6)], [T(-17, 0, 15, 5), T(-26, 0, 8, 2.4), T(-32, 0, 4, 0.7)]],
    open([t(-16, 8, 12), t(-14, 9, 8), t(-10, 9, 7)]));
  frill.setAttribute("d", poly(fillet([t(12, -10, 25), t(10, -4, 32), t(9, 4, 33), t(10, 11, 28), t(12, 12, 18), t(14, 7, 10), t(14, -7, 12)], [8, 8, 8, 8, 8, 8, 8])));
  face.dress(P, S, [[T(15, 0, 18, 6.6), T(22, 0, 14, 4.6), T(27, 0, 10.5, 2.4)], [T(18, 4, 22, 1.8), T(27, 6, 29, 0.4)], [T(18, -4, 22, 1.8), T(27, -5, 30, 0.4)], [T(25, 0, 15, 1.5), T(27.5, 0, 20, 0.4)]],
    seg(t(20, 5, 17), t(20, 5, 15.6)) + open([t(27, 2, 9.4), t(23, 4, 10), t(20, 5, 11.4)]));
  }
  fern(96, 80, 0, 16, 8);
  const over1 = soft(g), yaw = spring(REST[0]), low = spring(REST[1]);
  over1.sil.classList.add("hi");
  let last = "";

  function draw() {
    const key = yaw.x.toFixed(2) + "," + low.x.toFixed(4);
    if (key === last) return;
    last = key;
    // the body turns a little with the neck, and the grazer steps aside
    const F = frame(ROOT[0] - 8, ROOT[1], 0, TURN + yaw.x * 0.4, 1), p = (f, s, h) => P(...F(f, s, h)), a = rad(yaw.x * 0.6), k = low.x, L = (f, s) => [F(f, s, 23, 5.4), F(f, s, 4.4, 4.6)];
    const back = -yaw.x * 0.5, tl = [];
    drawTri(6 + yaw.x * 0.45);
    let tf = -12, ts = 0;
    for (let i = 0; i <= 7; i++) { const q = i / 7; tl.push(F(tf, ts, lerp(28, 4, Math.sin(q * 1.5)), lerp(9, 0.8, q ** 0.8))); const b = rad(180 + back * q * 1.4); tf += 5.8 * Math.cos(b); ts += 5.8 * Math.sin(b); }
    body.dress(P, S, [tl, L(-9, -6), L(11, -6), L(-9, 6), L(11, 6), [F(-9, 0, 30, 11.4), F(2, 0, 32, 12.4), F(11, 0, 32, 10.6)]],
      open([p(-14, 8, 21), p(-12, 10, 26), p(-7, 11, 28)]) + [[-9, 10.7], [11, 10.7]].map(([f, s]) => open([-2, 0, 2].map((d) => p(f + d, s, 2.4 - Math.abs(d) * 0.2)))).join(""));
    // the neck: out of the shoulders, up, and over at the end
    const ch = [F(11, 0, 34, 7.4)];
    let r = 5, h = 35;
    for (let i = 1; i <= 10; i++) {
      const q = i / 10, e = rad(lerp(lerp(48, 82, Math.sin(q * 2.4)), lerp(42, -34, q), k));
      r += 6.3 * Math.cos(e); h += 6.3 * Math.sin(e);
      ch.push(F(10 + r * Math.cos(a * Math.min(1, 0.4 + q)), r * Math.sin(a * Math.min(1, 0.4 + q)), h, lerp(7.4, 3, q ** 0.7)));
    }
    const at = (d, s, z, w = 0) => F(10 + (r + d) * Math.cos(a) - s * Math.sin(a), (r + d) * Math.sin(a) + s * Math.cos(a), h + z, w), e1 = P(...at(3.4, 3, 2.6));
    over1.dress(P, S, [ch, [at(0, 0, 0.6, 3.8), at(4, 0, 0.6, 4), at(11, 0, -1.8, 2.8)]],
      seg(e1, [e1[0], e1[1] + 1.6]) + open([P(...at(13, 1.6, -2.6)), P(...at(9, 2.8, -2)), P(...at(6, 3.4, -1.4))]));
    patch.setAttribute("d", chains(P, S, [[F(11, 0, 32, 10.6)]], 0.8));
  }
  const patch = mk("path", { class: "fo" }, g);

  const B = register(stage, (dt) => { const m = stepS(yaw, dt), n = stepS(low, dt); draw(); return m || n; });
  bag.add(B.unregister);
  let over = null;
  function retarget() {
    yaw.t = over ? over[0] : REST[0]; low.t = over ? over[1] * reach : REST[1];
    read.textContent = over ? Math.round(over[0] - REST[0]) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0), d = Math.atan2(y - ROOT[1], x - ROOT[0]) * 180 / Math.PI - TURN; over = [clamp(d < -120 ? d + 360 : d, -50, 135), clamp(Math.hypot(x - ROOT[0], y - ROOT[1]) / 60, 0.1, 1)]; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "dinosaurpark",
  means: "A long-necked and a three-horned dinosaur in a fenced paddock: the long neck swings round to the pointer, the tail the other way.",
  rules: [1, 3, 5, 8],
  range: [0.5, 0.8, 1],
  tour: [[302, 226], [153, 240], [111, 224], null],
  mount,
});

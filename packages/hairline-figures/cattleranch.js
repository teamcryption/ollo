/**
 * Cattle ranch: a railed corral of cows with a gambrel barn, a windpump and
 * a loading chute. The corral gate follows the pointer round its hinge, and
 * as it opens the cows move up to it one after another and the wheel of the
 * windpump turns. At rest the gate stands ajar, bright. The slider is how
 * far the gate can swing.
 *
 * The pattern: one angle on a spring, the rest following it.
 */
const { Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rad, rings, ringAt, spring, stepS, unproj, disposer, mk, pointer, put, register, solid } = HL;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
// the ground: a soft, uneven outline
const land = (cx, cy, rx, ry, b) => Array.from({ length: 72 }, (_, i) => {
  const a = (i / 72) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), w = 1 + 0.018 * Math.sin(3 * a + 1) + 0.014 * Math.sin(5 * a);
  return { u: cx + Math.sign(c) * Math.abs(c) ** 0.5 * (rx * w - b), v: cy + Math.sign(s) * Math.abs(s) ** 0.5 * (ry * w - b), nu: c, nv: s };
});
const REST = 14, HX = 72, HY = 98, GW = 29;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 1.74);
  fit(C, [[6, 6, 0], [152, 128, -7], [154, 10, -7], [2, 126, -7], [104, 14, 74], [26, 10, 50]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), W3 = (a) => a.map((q) => P(...q));
  const path = (d, cls, p = g) => mk("path", { d, class: cls }, p);
  const face = (a, cls = "", p = g) => path(poly(W3(a)), cls, p);
  const lines = (ls, cls = "nf lo", p = g) => path(ls.map((l) => open(W3(l))).join(""), cls, p);
  const form = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return prism(P, front, o, i, z0, z1); };
  const box = (x0, y0, x1, y1, z0, z1, r, b, p = g) => { const e = solid(p); put(e, form(x0, y0, x1, y1, z0, z1, r, b)); return e; };
  const cyl = (x, y, r, z0, z1, p = g, b = 1) => { const e = solid(p); put(e, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); return e; };
  put(solid(g), prism(P, front, land(78, 67, 77, 65, 0), land(78, 67, 77, 65, 2), -6, 0));

  // the barn, its gambrel end toward the viewer
  const bx = 10, ex = 46, by = 12, ey = 48, M = 28, GA = [[bx, 0], [bx, 20], [bx + 6, 33], [M, 41], [ex - 6, 33], [ex, 20], [ex, 0]];
  const end = (y) => GA.map(([x, z]) => P(x, y, z)), f = end(ey), bk = end(by);
  path(poly(hull(f.concat(bk))), "sil");
  path(open([f[1], f[2], f[3], f[4], f[5], f[6]]), "nf");
  path(open([f[4], bk[4]]) + open([f[5], bk[5]]), "nf lo");
  const E = (a) => a.map(([x, z]) => [x, ey, z]);
  face(E([[19, 0], [19, 18], [37, 18], [37, 0]]));
  lines([E([[28, 0], [28, 18]]), E([[19, 0], [28, 18]]), E([[19, 18], [28, 0]]), E([[28, 0], [37, 18]]), E([[28, 18], [37, 0]])]);
  face(E([[24, 23], [24, 31], [32, 31], [32, 23]]));
  for (const y of [18, 30]) face([[ex, y, 7], [ex, y + 7, 7], [ex, y + 7, 14], [ex, y, 14]]);

  // the windpump: a braced tower, a tail and a wheel of blades
  const wx = 104, wy = 16, TZ = 56, leg = (z) => 8 * (1 - z / 66);
  const corner = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  const bars = corner.map(([a, b]) => [[wx + a * 8, wy + b * 8, 0], [wx + a * leg(TZ), wy + b * leg(TZ), TZ]]);
  lines(bars.slice(0, 1), "nf lo");
  const braces = [], lv = [0, 16, 30, 43, 54];
  for (let i = 0; i < 4; i++) for (const sd of [(s, l, z) => [wx + s * l, wy + l, z], (s, l, z) => [wx + l, wy + s * l, z]]) {
    const a = lv[i], b = lv[i + 1];
    braces.push([sd(-1, leg(a), a), sd(1, leg(b), b)], [sd(1, leg(a), a), sd(-1, leg(b), b)], [sd(-1, leg(b), b), sd(1, leg(b), b)]);
  }
  lines(braces); lines(bars.slice(1), "nf sil");
  const HZ = 60, X = wx + 5, RR = 16;
  face([[wx - 8, wy, HZ - 1], [wx - 20, wy, HZ - 6], [wx - 20, wy, HZ + 6], [wx - 8, wy, HZ + 1]]);
  lines([[[wx - 8, wy, HZ], [X, wy, HZ]]], "nf");
  const ringY = (r) => poly(Array.from({ length: 40 }, (_, i) => P(X, wy + r * Math.cos(i * 0.15708), HZ + r * Math.sin(i * 0.15708))));
  path(ringY(RR), "sil");
  const blades = path("", "nf");
  path(ringY(4), "");

  // rails and posts
  const post = (x, y, h = 13) => { const a = P(x, y, 0), b = P(x, y, h); path(`M${a[0] - 1.5} ${a[1]}L${b[0] - 1.5} ${b[1]}q1.5 -1.4 3 0L${a[0] + 1.5} ${a[1]}Z`, ""); };
  const fence = (x0, y0, x1, y1, n, up = () => 0) => {
    const at = (t, z) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z + up(t)];
    lines([4, 7.5, 11].map((z) => [at(0, z), at(1, z)]), "nf");
    for (let i = 0; i <= n; i++) { const q = at(i / n, 0); post(q[0], q[1], 13 + q[2]); }
  };
  fence(54, 42, 122, 42, 5); fence(54, 42, 54, 98, 4);

  // the cows: [x, y, way, how far they come up]
  const K = 1.3, cows = [[71, 53, "x", 9, 13], [105, 60, "y", -12, 21], [87, 72, "y", 0, 36]].map(([x, y, way, dx, dy], i) => {
    const gr = mk("g", {}, g), L = (l, w, z) => (way === "x" ? [x + l * K, y + w * K, z * K] : [x - w * K, y + l * K, z * K]);
    const b = (l0, w0, l1, w1, z0, z1, r) => { const p = L(l0, w0, z0), q = L(l1, w1, z1); box(Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), p[2], q[2], r, 0.8, gr); };
    const near = way === "x" ? 1 : -1, sd = way === "x" ? 4.2 : -4.2;
    for (const [l, w] of [[-6.5, -near * 2.6], [5, -near * 2.6], [-6.5, near * 2.6], [5, near * 2.6]]) b(l - 1, w - 1, l + 1, w + 1, 0, 7, 0.6);
    b(-8.5, -4.2, 7, 4.2, 5.5, 15, 1.8);
    const pt = (a) => a.map(([l, z]) => P(...L(l, sd, z)));
    path(poly(HL.fillet(pt([[-6, 14.2], [-6, 9], [-2, 7.6], [0, 11], [-1.6, 14.2]]), [3, 3, 4, 4, 3])) + poly(HL.fillet(pt([[1.6, 12.5], [2.2, 7.6], [5.2, 7], [5.6, 11.6]]), [3, 3, 3, 3])), "nf", gr);
    for (const w of [-near, near]) path(poly([L(8, w * 2.4, 15.6), L(7.2, w * 5.8, 17.4), L(8.6, w * 5.6, 15)].map((q) => P(...q))), "", gr);
    b(6.4, -2.6, 10.6, 2.6, 10.5, 17.5, 0.9);
    lines([-1.6, 1.6].map((w) => [L(8.4, w, 17.5), L(8.8, w * 2, 19.4), L(9.4, w * 1.9, 20.6)]), "nf", gr);
    b(10, -1.9, 13, 1.9, 9.8, 13.6, 0.9);
    return { gr, dx, dy, i };
  });
  const rails = mk("g", {}, g); // the lead cow steps past this, and the gate, once she is through
  // the near rails, and the chute that climbs to the lorry's height
  const ramp = (t) => 14 * t;
  fence(122, 42, 122, 58, 1);
  const side = (y) => { face([[122, y, 0], [148, y, 0], [148, y, ramp(1) + 11], [122, y, 11]]); lines([[[122, y, 0.5], [148, y, ramp(1)]], [[122, y, 5.5], [148, y, ramp(1) + 5.5]], [[135, y, 0], [135, y, ramp(0.5) + 11]]]); };
  side(60);
  face([[122, 60, 0], [148, 60, 14], [148, 76, 14], [122, 76, 0]]);
  lines([0.2, 0.4, 0.6, 0.8].map((t) => [[122 + 26 * t, 60, 14 * t], [122 + 26 * t, 76, 14 * t]]));
  face([[148, 60, 0], [148, 60, 14], [148, 76, 14], [148, 76, 0]]);
  side(76);
  fence(122, 78, 122, 98, 1);
  fence(54, 98, HX, 98, 1);
  const gate = path("", "hi"), slats = path("", "nf lo");
  gate.classList.add("sil"); gate.classList.add("nf");
  fence(HX + GW + 1, 98, 122, 98, 2);
  post(HX, HY, 17);
  // two round bales by the barn
  for (const [x, y] of [[14, 72], [22, 92]]) {
    const c = (yy) => Array.from({ length: 28 }, (_, i) => P(x + 8 + 8 * Math.cos(i * 0.2244), yy, 8 + 8 * Math.sin(i * 0.2244)));
    path(poly(hull(c(y).concat(c(y + 12)))), "sil"); path(poly(c(y + 12)), "nf lo");
    path(poly(Array.from({ length: 20 }, (_, i) => P(x + 8 + 4.4 * Math.cos(i * 0.314), y + 12, 8 + 4.4 * Math.sin(i * 0.314)))), "nf lo");
  }

  const ang = spring(REST);
  let last = NaN;
  function draw() {
    const a = ang.x;
    if (a === last) return;
    last = a;
    const c = Math.cos(rad(a)), s = Math.sin(rad(a)), q = (d, z) => P(HX + d * c, HY + d * s, z);
    gate.setAttribute("d", poly([q(1.5, 2.5), q(1.5, 14), q(GW, 14), q(GW, 2.5)]));
    slats.setAttribute("d", [5.5, 8.3, 11.1].map((z) => open([q(1.5, z), q(GW, z)])).join("") + open([q(1.5, 2.5), q(GW, 14)]));
    let d = "";
    for (let i = 0; i < 12; i++) { const t = i * (Math.PI / 6) + rad(a) * 2.2, b = (r, o) => P(X, wy + r * Math.cos(t + o), HZ + r * Math.sin(t + o)); d += poly([b(4.4, 0), b(RR - 1.2, -0.04), b(RR - 1.2, 0.2)]); }
    blades.setAttribute("d", d);
    const lead = cows[2].gr, out = a > 55;
    if (out && lead.nextSibling) g.append(lead); else if (!out && lead.nextSibling !== rails) rails.before(lead);
    for (const w of cows) {
      const t = clamp((a - REST) / 84 - (2 - w.i) * 0.1, 0, 1), o = P(0, 0, 0), m = P(w.dx * t, w.dy * t, 0);
      w.gr.setAttribute("transform", `translate(${(m[0] - o[0]).toFixed(2)} ${(m[1] - o[1]).toFixed(2)})`);
    }
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);
  let at = null;
  function aim(p) {
    at = p;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      let a = (Math.atan2(y - HY, x - HX) * 180) / Math.PI;
      if (a < -90) a += 360;
      ang.t = clamp(a, 0, max);
    } else ang.t = REST;
    read.textContent = p ? Math.round(ang.t) + "°" : "rest";
    B.wake();
  }
  aim(null); draw();
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; aim(at); }, destroy: bag.dispose };
}

hairline({
  name: "cattleranch",
  means: "A cattle ranch: the corral gate swings to the pointer, the cows come up to it in turn and the windpump's wheel goes round.",
  rules: [1, 3, 5, 6],
  range: [60, 115, 125],
  tour: [[109, 214], [150, 235], [215, 235], null],
  mount,
});

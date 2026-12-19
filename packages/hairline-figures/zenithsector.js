/**
 * Zenith sector: a long telescope hung from a pivot at the top of a pillar,
 * its eyepiece end riding along a graduated arc near the floor. The pointer
 * is where the star is: the tube swings on its top pivot toward it, on a
 * spring, and the read-out gives the angle from the zenith. At rest the tube
 * leans a few degrees and the index dot on the arc is bright. The slider is
 * the widest swing.
 *
 * The pattern: a continuous aim (spotlights), on one angle; the hit reads the
 * pointer's screen x against the pivot, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const H = 132, L = 104, UP = 14, REST = -7;
const deg = (a) => (a * Math.PI) / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 1.9);
  const tip = (a) => [L * Math.sin(deg(a)), 0, H - L * Math.cos(deg(a))];
  fit(C, [[-40, -34, 0], [40, 20, 0], [40, -34, 0], [-40, 20, 0], [0, 0, H + UP + 6], tip(-32), tip(32)], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-40, -34, 40, 20, 8, 2);
  put(solid(g), prism(P, front, br, bi, 0, 5));
  const [pr, pi] = rings(-7, -24, 7, -12, 3, 1.2);
  put(solid(g), prism(P, front, pr, pi, 5, H + 6));
  const [ar, ai] = rings(-4, -14, 4, 0, 1.5, 0.8);
  put(solid(g), prism(P, front, ar, ai, H - 4, H + 4));
  // the arc: a flat graduated band in the plane y = -5, behind the tube
  const arcPts = (r) => Array.from({ length: 31 }, (_, i) => { const a = deg(-34 + (i * 68) / 30); return P(r * Math.sin(a), -5, H - r * Math.cos(a)); });
  mk("path", { d: poly(arcPts(L + 3).concat(arcPts(L - 7).reverse())) }, g);
  let ticks = "";
  for (let a = -30; a <= 30; a += 5) { const t = deg(a), r0 = a % 15 ? L : L - 3; ticks += seg(P(r0 * Math.sin(t), -5, H - r0 * Math.cos(t)), P((L + 2) * Math.sin(t), -5, H - (L + 2) * Math.cos(t))); }
  mk("path", { d: ticks, class: "nf lo" }, g);
  const tube = mk("path", { class: "sil" }, g), lens = mk("path", { class: "nf lo" }, g), eye = mk("path", { class: "sil" }, g);
  const cap = mk("path", { d: poly(circ(4.5, 24).map((q) => P(q.u, 2, H + q.v))) }, g);
  const dot = mk("circle", { r: 2.4, class: "dot" }, g);
  void cap;

  /** A tube from a to b, radius r0 at a and r1 at b: hull of its two end rings. */
  function tubeD(a, b, r0, r1) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d), u = d.map((x) => x / n);
    const e1 = [0, 1, 0], e2 = [u[1] * e1[2] - u[2] * e1[1], u[2] * e1[0] - u[0] * e1[2], u[0] * e1[1] - u[1] * e1[0]];
    const ring = (c, r) => Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return P(c[0] + r * (Math.cos(t) * e1[0] + Math.sin(t) * e2[0]), c[1] + r * (Math.cos(t) * e1[1] + Math.sin(t) * e2[1]), c[2] + r * (Math.cos(t) * e1[2] + Math.sin(t) * e2[2])); });
    const A = ring(a, r0), B = ring(b, r1);
    return { sil: poly(hull(A.concat(B))), a: poly(A) };
  }

  const ang = spring(REST);
  let last = NaN, over = false;
  function draw() {
    const a = Math.round(ang.x * 100) / 100;
    if (a === last) return;
    last = a;
    const s = Math.sin(deg(a)), c = Math.cos(deg(a));
    const top = [-UP * s, 3, H + UP * c], bot = [L * s, 3, H - L * c], end = [(L + 9) * s, 3, H - (L + 9) * c];
    const t = tubeD(top, bot, 6, 4);
    tube.setAttribute("d", t.sil);
    lens.setAttribute("d", t.a);
    eye.setAttribute("d", tubeD(bot, end, 2.6, 2.6).sil);
    place(dot, P((L - 2) * s, -5, H - (L - 2) * c));
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);
  const piv = P(0, 0, H), dx = P(1, 0, 0)[0] - P(0, 0, 0)[0], low = P(0, 0, 0)[1] + 40, high = P(0, 0, H + UP)[1] - 20;

  function set(p) {
    over = !!p && Math.abs(p[0] - piv[0]) < 150 && p[1] < low && p[1] > high;
    const a = over ? clamp((Math.atan2((p[0] - piv[0]) / dx, L * 0.8) * 180) / Math.PI, -maxA, maxA) : REST;
    ang.t = a;
    tube.classList.toggle("hi", over);
    dot.setAttribute("class", over ? "dot off" : "dot");
    read.textContent = over ? `${a > 0 ? "+" : ""}${Math.round(a)}°` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: set, leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { maxA = v; }, destroy: bag.dispose };
}

hairline({
  name: "zenithsector",
  means: "A zenith sector: the long telescope swings on its top pivot toward the pointer, along the graduated arc.",
  rules: [1, 3, 5, 8],
  range: [12, 24, 30],
  tour: [[150, 199], [200, 212], [231, 240], null],
  mount,
});

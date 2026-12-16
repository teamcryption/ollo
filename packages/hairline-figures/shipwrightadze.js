/**
 * Shipwright adze: a long-handled adze, its curved flat blade set across the
 * handle's end, swung over a squared ship's timber to dress its top. The
 * pointer's height is the swing: up the stage the adze rises overhead, down
 * it comes and the blade bites the timber. At rest it is half raised, its
 * edge bright. The slider is how high the swing can go.
 *
 * The pattern: one continuous angle on a spring, read from the pointer's
 * screen height against fixed rest points, never the moving blade.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rad, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const O = [0, -40, 80], L = 60, BL = 24, ZB = 20, LOW = -80, REST = -22, TOP = 12, V = [0.612, 0.612, 0.5];

function tube(P, a, b, sec, s) {
  const d = b.map((x, i) => x - a[i]), n = Math.hypot(...d), w = d.map((x) => x / n);
  const ref = Math.abs(w[2]) < 0.97 ? [0, 0, 1] : [1, 0, 0];
  let u = [w[1] * ref[2] - w[2] * ref[1], w[2] * ref[0] - w[0] * ref[2], w[0] * ref[1] - w[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
  const ring = (o) => sec.map((q) => P(...[0, 1, 2].map((j) => o[j] + q.u * u[j] + q.v * v[j])));
  const A = ring(a), Bq = ring(b);
  s.sil.setAttribute("d", poly(hull(A.concat(Bq))));
  s.cr.setAttribute("d", poly(w[0] * V[0] + w[1] * V[1] + w[2] * V[2] > 0 ? Bq : A));
}

function pose(t) {
  const d = [0, Math.cos(rad(t)), Math.sin(rad(t))], e = [0, -d[2], d[1]];
  const c = O.map((o, j) => o + L * d[j]), tip = c.map((x, j) => x - BL * e[j] - 3 * d[j]);
  return { d, e, c, tip };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = LOW + (TOP - LOW) * value;
  const C = Cam(45, 0.5, 1.9);
  const hi = pose(TOP), lo = pose(LOW);
  fit(C, [[-14, -72, 0], [14, 56, 0], [14, -72, 0], [-14, 56, 0], hi.c, hi.tip, O, lo.tip], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the timber, squared, with two hollows already dressed into its top
  const [tr, ti] = rings(-14, -72, 14, 56, 3, 1.4);
  put(solid(g), prism(P, front, tr, ti, 0, ZB));
  for (const y of [0, 24]) mk("path", { d: open([-11, -5, 0, 5, 11].map((x) => P(x, y + 4 * Math.cos((x / 11) * 1.4), ZB))), class: "nf lo" }, g);
  const blade = solid(g), edge = mk("path", { class: "nf" }, g), socket = solid(g), handle = solid(g);
  const sec = rrect(-10, -1.3, 10, 1.3, 1, 4);
  const ang = spring(REST);
  const y0 = P(...lo.c)[1], y1 = P(...hi.c)[1];
  let lastA = NaN, lastP = null;

  function draw() {
    if (Math.abs(ang.x - lastA) < 0.01) return;
    lastA = ang.x;
    const p = pose(ang.x), back = p.c.map((x, j) => x - 3 * p.d[j]);
    tube(P, back, p.tip, sec, blade);
    const t = p.tip.map((x, j) => x - 0.8 * p.e[j]);
    edge.setAttribute("d", seg(P(t[0] - 9.5, t[1], t[2]), P(t[0] + 9.5, t[1], t[2])));
    tube(P, p.c.map((x, j) => x - 5 * p.d[j]), p.c.map((x, j) => x + 4 * p.d[j]), circ(4.2, 20), socket);
    tube(P, O, p.c.map((x, j) => x - 5 * p.d[j]), circ(3, 16), handle);
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(p) {
    lastP = p;
    ang.t = p ? clamp(LOW + ((y0 - p[1]) / (y0 - y1)) * (TOP - LOW), LOW, max) : Math.min(REST, max);
    edge.setAttribute("class", "nf hi");
    read.textContent = p ? Math.round(ang.t - LOW) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => retarget(p), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  draw();
  return {
    set: (v) => { max = LOW + (TOP - LOW) * v; retarget(lastP); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "shipwrightadze",
  means: "A shipwright's adze over a squared timber: the pointer's height swings the blade up overhead, or down to bite the wood.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1],
  tour: [[200, 100], [243, 166], [200, 140], null],
  mount,
});

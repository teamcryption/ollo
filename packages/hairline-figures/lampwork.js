/**
 * Lampwork: a bench torch on its foot, a long flame from the nozzle, a steel
 * mandrel laid across the flame and a glass rod melting onto the bead wound
 * round it. The pointer is the work: the nearer it comes to the hot spot of
 * the flame, the bigger the bead grows, on a spring. At rest a small bead
 * sits in the flame, bright. The slider is how big the bead can grow.
 *
 * The pattern: a continuous value from distance (terrain's falloff, one
 * part); the hit is on the fixed plane through the torch's axis.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZT = 30, BX = 16, REST = 5.5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[-62, -16, 0], [-22, 16, 0], [-62, 16, 0], [40, 0, ZT], [BX, -44, ZT], [BX, 36, ZT], [BX + 26, 34, ZT + 66], [BX, 0, ZT - 16]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  /** A ring of n screen points of radius r round the axis d, centred at c. */
  function axisRing(c, d, r, n = 24) {
    let u = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [d[1], -d[0], 0];
    const un = Math.hypot(...u); u = u.map((x) => x / un);
    const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
    return Array.from({ length: n }, (_, i) => {
      const t = (i / n) * Math.PI * 2, q = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
      return P(q(0), q(1), q(2));
    });
  }
  function tube(a, b, r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d), e = d.map((x) => x / n);
    return [axisRing(a, e, r), axisRing(b, e, r)];
  }

  // the foot and its post
  const [fr, fi] = rings(-62, -16, -22, 16, 5, 1.4);
  put(solid(g), prism(P, front, fr, fi, 0, 8));
  const [pr, pi] = rings(-46, -4, -38, 4, 3, 1);
  put(solid(g), prism(P, front, pr, pi, 8, ZT - 6));
  // the torch: body, two valve knobs, nozzle
  const X = [1, 0, 0];
  const [b0, b1] = tube([-60, 0, ZT], [-20, 0, ZT], 8);
  mk("path", { class: "sil", d: poly(hull(b0.concat(b1))) }, g);
  for (const kx of [-54, -42]) {
    const [kr, ki] = rings(kx - 2.8, -2.8, kx + 2.8, 2.8, 2.8, 1);
    put(solid(g), prism(P, front, kr, ki, ZT + 6, ZT + 12));
  }
  const [n0, n1] = tube([-20, 0, ZT], [-8, 0, ZT], 5);
  mk("path", { class: "sil", d: poly(hull(n0.concat(n1))) }, g);
  mk("path", { class: "nf lo", d: poly(n1) + poly(b1) }, g);
  // the flame: an outer envelope and the inner cone
  const flame = (x0, x1, r0, rm) => {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10, r = t < 0.35 ? lerp(r0, rm, t / 0.35) : rm * Math.sqrt(Math.max(0, (1 - t) / 0.65));
      pts.push(...axisRing([lerp(x0, x1, t), 0, ZT], X, Math.max(r, 0.01), 16));
    }
    return poly(hull(pts));
  };
  mk("path", { class: "nf", d: flame(-8, 40, 4.5, 8) }, g);
  mk("path", { class: "nf lo", d: flame(-8, 6, 3.5, 3.5) }, g);
  // the mandrel's far half, the bead, its near half, the glass rod
  const back = mk("path", { class: "nf sil" }, g);
  const bead = mk("path", { class: "sil hi" }, g);
  const lip = mk("path", { class: "nf lo" }, g);
  const near = mk("path", { class: "nf sil" }, g);
  const rod = mk("path", { class: "sil" }, g);
  const rodEnd = mk("path", { class: "nf lo" }, g);
  back.setAttribute("d", seg(P(BX, -44, ZT), P(BX, 0, ZT)));

  const r = spring(REST);
  let last = -1, over = null;
  function draw() {
    const rr = Math.round(r.x * 100) / 100;
    if (rr === last) return;
    last = rr;
    const pts = [];
    for (let i = 1; i < 10; i++) {
      const ph = (i / 10) * Math.PI, z = ZT + rr * Math.cos(ph), rq = rr * Math.sin(ph);
      for (let j = 0; j < 24; j++) { const t = (j / 24) * Math.PI * 2; pts.push(P(BX + rq * Math.cos(t), rq * Math.sin(t), z)); }
    }
    pts.push(P(BX, 0, ZT + rr), P(BX, 0, ZT - rr));
    bead.setAttribute("d", poly(hull(pts)));
    lip.setAttribute("d", poly(axisRing([BX, rr * 0.72, ZT], [0, 1, 0], rr * 0.68)));
    near.setAttribute("d", seg(P(BX, rr * 0.72, ZT), P(BX, 36, ZT)));
    const tip = [BX + 0.4 * rr, 0.3 * rr, ZT + 0.85 * rr], end = [BX + 26, 34, ZT + 66];
    const [t0, t1] = tube(tip, end, 2.2);
    rod.setAttribute("d", poly(hull(t0.concat(t1))));
    rodEnd.setAttribute("d", poly(t1));
  }

  const B = register(stage, (dt) => { const m = stepS(r, dt); draw(); return m; });
  bag.add(B.unregister);
  function retarget() {
    const c = over === null ? null : clamp(1 - over / 90, 0, 1);
    r.t = c === null ? REST : lerp(3, 3 + 8 * amp, c);
    read.textContent = c === null ? "rest" : `${Math.round(2 * r.t)} mm`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZT), d = Math.hypot(x - BX, y);
      over = d > 120 ? null : d;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  draw();
  return { set: (v) => { amp = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "lampwork",
  means: "A bench torch melting a glass rod onto a bead on a mandrel: the bead grows as the pointer nears the flame.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.4],
  tour: [[249, 191], [150, 150], [310, 230], null],
  mount,
});

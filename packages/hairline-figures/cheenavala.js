/**
 * Cheenavala: a Chinese fishing net, a long boom balanced on an A-frame on a
 * stone pier, stones hung on ropes at its short end, and at its long end four
 * bowed spars holding a square net over the water. The pointer is how far
 * out it reaches over the water: the boom tips on a spring, the net sinking
 * toward the surface. At rest the net hangs raised, its rim bright. The
 * slider is how deep the boom can dip.
 *
 * The pattern: a continuous input on a spring; the hit is on the water's
 * plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PZ = 36, TIP = 76, TAIL = 36, REST = 14, DIP = 40, NS = 19;
const STONES = [[-36, 12], [-31, 17], [-26, 10]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let depth = value;
  const C = Cam(45, 0.5, 2.3);
  const tipAt = (deg) => [TIP * Math.cos((deg * Math.PI) / 180), 0, PZ + TIP * Math.sin((deg * Math.PI) / 180)];
  const hi = tipAt(REST), lo = tipAt(REST - DIP);
  fit(C, [[-40, -16, 0], [hi[0] + NS, NS, hi[2] + 2], [hi[0] + NS, -NS, hi[2] + 2], [lo[0] + NS, NS, -2], [110, 38, 0], [16, -38, 0], [-40, 0, PZ + 16]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  /** A tapered rod from a to b: its silhouette path. */
  function tube(a, b, r0, r1) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d), e = d.map((x) => x / n);
    let u = Math.abs(e[2]) > 0.9 ? [1, 0, 0] : [-e[1], e[0], 0];
    const un = Math.hypot(...u); u = u.map((x) => x / un);
    const v = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]];
    const ring = (o, r) => Array.from({ length: 14 }, (_, i) => {
      const t = (i / 14) * Math.PI * 2;
      return P(...[0, 1, 2].map((j) => o[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])));
    });
    return poly(hull(ring(a, r0).concat(ring(b, r1))));
  }

  mk("path", { class: "nf dash", d: poly(ringAt(P, rrect(18, -38, 112, 38, 14, 8), 0)) }, g);
  const [pr, pi] = rings(-30, -16, 14, 16, 4, 1.4);
  put(solid(g), prism(P, front, pr, pi, 0, 9));
  const legs = (y) => tube([-12, y, 9], [0, y * 0.3, PZ], 1.6, 1.3) + tube([12, y, 9], [0, y * 0.3, PZ], 1.6, 1.3);
  mk("path", { class: "sil", d: legs(-12) }, g);
  const tail = mk("g", {}, g), boom = mk("path", { class: "sil" }, g);
  const ropes = mk("path", { class: "nf lo" }, tail), stones = STONES.map(() => solid(tail));
  mk("path", { class: "sil", d: legs(12) }, g);
  const spars = mk("path", { class: "nf sil" }, g), net = mk("path", { class: "nf lo" }, g), rim = mk("path", { class: "nf hi" }, g);

  const th = spring(REST);
  let last = NaN;
  function draw() {
    const a = th.x;
    if (Math.abs(a - last) < 0.01) return;
    last = a;
    const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180), at = (t) => [t * c, 0, PZ + t * s];
    boom.setAttribute("d", tube(at(-TAIL - 4), at(TIP), 2.4, 1.4));
    let rd = "";
    STONES.forEach(([t, len], k) => {
      const [x, , z] = at(t);
      rd += seg(P(x, 0, z), P(x, 0, z - len));
      const [r, i] = rings(x - 3, -3, x + 3, 3, 1.6, 0.7);
      put(stones[k], prism(P, front, r, i, z - len - 6, z - len));
    });
    ropes.setAttribute("d", rd);
    const T = at(TIP), corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [T[0] + i * NS, j * NS, T[2] - 12]);
    const bottom = [T[0], 0, T[2] - 26];
    spars.setAttribute("d", corners.map((q) => open([P(...T), P((T[0] + q[0]) / 2, q[1] / 2, T[2] - 2), P(...q)])).join(""));
    rim.setAttribute("d", poly(corners.map((q) => P(...q))));
    let nd = corners.map((q) => seg(P(...q), P(...bottom))).join("");
    const mid = corners.map((q) => P((q[0] + bottom[0]) / 2, q[1] / 2, (q[2] + bottom[2]) / 2));
    nd += poly(mid);
    net.setAttribute("d", nd);
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let t = -1;
    if (p) { const [x, y] = unproj(C, p[0], p[1], 0); if (x > -30 && x < 130 && Math.abs(y) < 70) t = clamp(x / 100, 0, 1); }
    th.t = t < 0 ? REST : REST - DIP * depth * t;
    read.textContent = t < 0 ? "rest" : Math.round(th.t) + "°";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { depth = v; }, destroy: bag.dispose };
}

hairline({
  name: "cheenavala",
  means: "A Chinese fishing net: the further the pointer reaches over the water, the lower the boom dips its square net.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[256, 131], [296, 251], [180, 180], null],
  mount,
});

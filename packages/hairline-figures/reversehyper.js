/**
 * Reverse hyper: a raised padded bench on a rear post and two front posts,
 * and under its back end a hinged pendulum arm with a padded roller across
 * its foot and a weight horn. The pointer's height swings the arm up toward
 * it on a spring. At rest the arm hangs a little back, bright. The slider is
 * the reach of the swing.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const QX = 54, QZ = 46, ARM = 36, REST = 16;
const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
function tube(P, a, b, r, n = 20) {
  const d = [0, 1, 2].map((j) => b[j] - a[j]), L = Math.hypot(...d), e = d.map((x) => x / L);
  let u = cr(e, Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]); const m = Math.hypot(...u); u = u.map((x) => x / m);
  const v = cr(e, u), pts = [];
  for (const c of [a, b]) for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, p = r * Math.cos(t), q = r * Math.sin(t);
    pts.push(P(c[0] + p * u[0] + q * v[0], c[1] + p * u[1] + q * v[1], c[2] + p * u[2] + q * v[2]));
  }
  return poly(hull(pts));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-8, -18, 0], [70, 18, 0], [70, -18, 0], [-8, 18, 0], [-6, 0, 62], [QX + ARM + 6, 0, QZ + 6], [QX + ARM * 0.7, 0, QZ + ARM * 0.7 + 6]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const blk = (x0, y0, x1, y1, z0, z1, r, b) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  blk(-8, -18, 70, 18, 0, 4, 5, 1.8);
  blk(2, -4, 8, 4, 4, 50, 2, 0.8);
  blk(36, -16, 42, -10, 4, 50, 2, 0.8);
  blk(36, 10, 42, 16, 4, 50, 2, 0.8);
  blk(-6, -14, 50, 14, 50, 59, 5, 1.6);
  blk(-10, -12, -6, 12, 47, 51, 1.6, 0.6);
  blk(46, -4, 56, 4, 44, 50, 1.6, 0.6);
  const arm = mk("path", { class: "sil" }, g), horn = mk("path", { class: "sil" }, g), roller = mk("path", { class: "sil" }, g), cap = mk("path", { class: "nf lo" }, g);
  mk("path", { class: "sil", d: tube(P, [QX, -7, QZ], [QX, 7, QZ], 1.8, 16) }, g);
  roller.classList.add("hi");

  const sw = spring(REST);
  let last = NaN;
  function draw() {
    if (Math.abs(sw.x - last) < 0.01) return;
    last = sw.x;
    const t = (sw.x * Math.PI) / 180, s = Math.sin(t), c = Math.cos(t), E = [QX + ARM * s, 0, QZ - ARM * c];
    arm.setAttribute("d", tube(P, [QX, 0, QZ], E, 2.4, 16));
    const H = [E[0] + 7 * s, 0, E[2] - 7 * c];
    horn.setAttribute("d", tube(P, E, H, 1.6, 12));
    roller.setAttribute("d", tube(P, [E[0], -13, E[2]], [E[0], 13, E[2]], 4.8, 28));
    const cp = [];
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; cp.push(P(E[0] + 2.4 * Math.cos(a), 13, E[2] + 2.4 * Math.sin(a))); }
    cap.setAttribute("d", poly(cp));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sw, dt); draw(); return m; });
  bag.add(B.unregister);

  const top = P(QX, 0, QZ + 20)[1], bot = P(QX, 0, QZ - ARM)[1] + 20;
  function move([, sy]) {
    sw.t = clamp((bot - sy) / (bot - top), 0, 1) * reach;
    read.textContent = Math.round(sw.t) + "°";
    B.wake();
  }
  function leave() { sw.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "reversehyper",
  means: "A reverse hyper bench: the pointer's height swings the pendulum arm and its roller up behind the pad.",
  rules: [3, 5, 6, 8],
  range: [40, 70, 85],
  tour: [[247, 189], [300, 40], [300, 300], null],
  mount,
});

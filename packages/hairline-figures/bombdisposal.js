/**
 * Bomb disposal: a tracked robot on a patch of ground, a camera mast on its
 * body and a two-part arm on a turret, and a suitcase standing ahead of it.
 * The pointer over the ground sends the arm out: the nearer the pointer is
 * to the suitcase, the closer the gripper comes to its handle. At rest the
 * arm is half raised and the suitcase is bright. The slider is the reach.
 *
 * The pattern: one continuous value (a spring) from the pointer's distance.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, seg, unproj,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const SH = [30, 20, 28], L1 = 27, L2 = 27, HANDLE = [84, 20, 27], REST = 0.3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-10, -10, 0], [112, 46, 0], [112, -10, 0], [-10, 46, 0], [12, 20, 40], [60, 20, 52]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const wheel = (x, y, z, r) => { const pts = []; for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; pts.push(P(x + r * Math.cos(a), y, z + r * Math.sin(a))); } return poly(pts); };

  box(g, -10, -10, 112, 46, 0, 3, 8, 2);
  box(g, -2, 3, 44, 12, 3, 15, 6, 1.2);
  box(g, 4, 10, 38, 30, 9, 24, 4, 1.4);
  const mast = box(g, 9, 16, 15, 24, 24, 34, 1.5, 0.6);
  box(mast.g, 6, 14, 18, 26, 34, 40, 2.5, 1);
  const nearT = box(g, -2, 28, 44, 37, 3, 15, 6, 1.2);
  mk("path", { class: "nf lo", d: [4, 15, 26, 37].map((x) => wheel(x, 37, 9, 4)).join("") }, nearT.g);
  const suit = box(g, 80, 6, 89, 34, 3, 24, 2.5, 1);
  mk("path", { class: "nf lo", d: seg(P(80, 12, 14), P(80, 28, 14)) }, suit.g);
  mk("path", { class: "nf", d: open([P(84.5, 15, 24), P(84.5, 15, 27), P(84.5, 17, 28.5), P(84.5, 23, 28.5), P(84.5, 25, 27), P(84.5, 25, 24)]) }, suit.g);
  box(g, 24, 14, 36, 26, 24, 29, 4, 1.2);
  const arm = mk("g", {}, g);
  const up = mk("path", {}, arm), fore = mk("path", {}, arm), grip = mk("path", { class: "nf" }, arm), elbow = mk("path", { class: "lo nf" }, arm);

  const caps = (a, b, w) => {
    const pts = [];
    for (const c of [a, b]) for (let i = 0; i < 12; i++) {
      const t = (i / 12) * Math.PI * 2, s = w * Math.sin(t), k = w * Math.cos(t);
      pts.push(P(c[0] + k, c[1] + s, c[2]), P(c[0], c[1] + s, c[2] + k), P(c[0] + k, c[1], c[2] + s));
    }
    return poly(hull(pts));
  };
  const t = spring(REST);
  let last = NaN;
  function draw() {
    const k = clamp(t.x, 0, 1);
    if (k === last) return;
    last = k;
    const G = [lerp(46, HANDLE[0], k), 20, lerp(46, HANDLE[2] + 4, k)];
    const dx = G[0] - SH[0], dz = G[2] - SH[2], d = clamp(Math.hypot(dx, dz), 8, L1 + L2 - 0.5);
    const a = Math.atan2(dz, dx) + Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
    const E = [SH[0] + L1 * Math.cos(a), 20, SH[2] + L1 * Math.sin(a)];
    up.setAttribute("d", caps(SH, E, 2.6));
    fore.setAttribute("d", caps(E, G, 2.1));
    elbow.setAttribute("d", seg(P(E[0], 20, E[2]), P(SH[0], 20, SH[2])) + seg(P(E[0], 20, E[2]), P(G[0], 20, G[2])));
    grip.setAttribute("d", open([P(G[0] - 1, 16, G[2]), P(G[0], 16, G[2] - 5), P(G[0] + 1, 17, G[2] - 7)]) + open([P(G[0] - 1, 24, G[2]), P(G[0], 24, G[2] - 5), P(G[0] + 1, 23, G[2] - 7)]) + open([P(G[0], 16, G[2]), P(G[0], 24, G[2])]));
  }
  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on the ground plane, which never moves; closeness to the suitcase
  function setTarget(p) {
    let k = -1;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (x > -10 && x < 112 && y > -10 && y < 46) k = clamp(1 - Math.hypot(x - 84, y - 20) / 110, 0.31, 1) * reach;
    }
    t.t = k < 0 ? REST : k;
    up.classList.toggle("hi", k >= 0); fore.classList.toggle("hi", k >= 0);
    suit.sil.classList.toggle("hi", k < 0);
    const G = [lerp(46, HANDLE[0], t.t), lerp(46, HANDLE[2] + 4, t.t)];
    read.textContent = k < 0 ? "rest" : Math.round(Math.hypot(G[0] - HANDLE[0], G[1] - 4 - HANDLE[2]) * 2) + " cm";
    B.wake();
  }
  draw();
  setTarget(null);
  bag.add(pointer(stage, { move: (p) => setTarget(p), leave: () => setTarget(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "bombdisposal",
  means: "A tracked bomb disposal robot: the nearer the pointer is to the suitcase, the further its arm reaches toward the handle.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1],
  tour: [[241, 209], [200, 190], [160, 170], null],
  mount,
});

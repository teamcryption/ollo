/**
 * Landmine press: a floor plate with a swivel post, its sleeve holding one
 * end of a barbell, a weight plate loaded near the other end and the bare
 * loading sleeve past it. The pointer is where the lifter pushes: the bar
 * pivots up about the post to point at it, on a spring. At rest the bar
 * leans low, its loading sleeve bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous aim (a spring on an angle); the pointer is read
 * on the bar's fixed vertical plane, which never moves.
 */
const {
  Cam, fit, facing, hull, poly, prism, proj, rings, circ, clamp, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PZ = 11, L1 = 78, L2 = 85, L3 = 104, PR = 21, LO = 12, HI = 58, REST = 24;
const sub = (a, b) => a.map((x, i) => x - b[i]);
function ring3(c, d, r, n) {
  const w = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let u = [d[1] * w[2] - d[2] * w[1], d[2] * w[0] - d[0] * w[2], d[0] * w[1] - d[1] * w[0]];
  const ul = Math.hypot(...u); u = u.map((x) => x / ul);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI, a = Math.cos(t) * r, b = Math.sin(t) * r; return [0, 1, 2].map((j) => c[j] + a * u[j] + b * v[j]); });
}
function tube(P, a, b, r, n = 20) {
  const d0 = sub(b, a), L = Math.hypot(...d0), d = d0.map((x) => x / L);
  return poly(hull(ring3(a, d, r, n).concat(ring3(b, d, r, n)).map((q) => P(...q))));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.0);
  const at = (deg, s) => [s * Math.cos(deg * Math.PI / 180), 0, PZ + s * Math.sin(deg * Math.PI / 180)];
  const ext = [[-16, -16, 0], [16, 16, 0], [16, -16, 0], [-16, 16, 0]];
  for (const deg of [LO, HI]) { const c = at(deg, L2); ext.push(at(deg, L3), [c[0], PR, c[2] + PR], [c[0], -PR, c[2] - PR], [c[0], PR, c[2] - PR]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-16, -16, 16, 16, 5, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 3));
  put(solid(g), prism(P, front, circ(5.5, 28), circ(4, 28), 3, PZ - 2));
  const path = (cls) => mk("path", { class: cls }, g);
  const sleeve = path("sil"), shaft = path("sil"), plate = path("sil"), face = path("nf lo"), collar = path("sil"), load = path("sil hi");
  const th = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const a = Math.round(th.x * 100) / 100;
    if (a === last) return;
    last = a;
    const d = [Math.cos(a * Math.PI / 180), 0, Math.sin(a * Math.PI / 180)];
    sleeve.setAttribute("d", tube(P, at(a, -4), at(a, 20), 4.2));
    shaft.setAttribute("d", tube(P, at(a, 20), at(a, L1), 2));
    plate.setAttribute("d", tube(P, at(a, L1), at(a, L2 - 1), PR, 40));
    face.setAttribute("d", poly(ring3(at(a, L2 - 1), d, PR - 4, 32).map((q) => P(...q))));
    collar.setAttribute("d", tube(P, at(a, L2 - 1), at(a, L2 + 3), 4));
    load.setAttribute("d", tube(P, at(a, L2 + 3), at(a, L3), 2.8));
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);
  const o = P(0, 0, PZ), e1 = P(1, 0, PZ), e2 = P(0, 0, PZ + 1);
  const ex = [e1[0] - o[0], e1[1] - o[1]], ez = [e2[0] - o[0], e2[1] - o[1]], det = ex[0] * ez[1] - ex[1] * ez[0];
  function aim(p) {
    let deg = null;
    if (p) {
      const dx = p[0] - o[0], dy = p[1] - o[1];
      const u = (dx * ez[1] - dy * ez[0]) / det, w = (ex[0] * dy - ex[1] * dx) / det;
      if (u > 12 && Math.hypot(u, w) < L3 + 30) deg = clamp(Math.atan2(w, u) * 180 / Math.PI, LO, HI);
    }
    th.t = deg ?? REST;
    read.textContent = deg == null ? "rest" : Math.round(deg) + "°";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return {
    set: (v) => { th.k = 100 * v; th.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "landminepress",
  means: "A landmine press: the loaded barbell pivots up about its floor post to point at the pointer, plate and sleeve riding along.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[300, 210], [272, 113], [251, 50], null],
  mount,
});

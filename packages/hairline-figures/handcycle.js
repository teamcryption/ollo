/**
 * Handcycle: an arm-powered trike, two big rear wheels on an axle, a low
 * bucket seat with its backrest, a long frame to a small front wheel in its
 * fork, and on top of the fork the crank housing with two hand cranks and
 * their grips. The pointer is where the hands push: the cranks turn about
 * the housing to point at it, on a spring, and the farther it is the higher
 * the cadence read. At rest the cranks hang forward, bright.
 * The slider is how quickly they follow.
 *
 * The pattern: a continuous aim (a spring on an angle); the pointer is read
 * on the crank's fixed vertical plane, which never moves.
 */
const {
  Cam, fit, hull, poly, proj, prism, facing, rings, clamp, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RW = 22, RY = 24, FX = 92, FR = 14, CX = 80, CZ = 54, CL = 13, REST = -20;
const sub = (a, b) => a.map((x, i) => x - b[i]);
const wrap = (a) => a - 360 * Math.round(a / 360);
function ring3(c, d, r, n) {
  const w = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let u = [d[1] * w[2] - d[2] * w[1], d[2] * w[0] - d[0] * w[2], d[0] * w[1] - d[1] * w[0]];
  const ul = Math.hypot(...u); u = u.map((x) => x / ul);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI, a = Math.cos(t) * r, b = Math.sin(t) * r; return [0, 1, 2].map((j) => c[j] + a * u[j] + b * v[j]); });
}
function tube(P, a, b, r, n = 16) {
  const d0 = sub(b, a), L = Math.hypot(...d0), d = d0.map((x) => x / L);
  return poly(hull(ring3(a, d, r, n).concat(ring3(b, d, r, n)).map((q) => P(...q))));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-RW, -RY - 2, 0], [RW, RY + 2, 0], [-RW, RY, 2 * RW], [FX + FR, 0, 0], [CX, -16, CZ + CL + 3], [CX, 16, CZ + CL + 3], [CX + CL + 2, 16, CZ], [0, -12, 40]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const path = (cls, d) => { const e = mk("path", { class: cls }, g); if (d) e.setAttribute("d", d); return e; };
  const wheel = (x, y, z, r) => {
    path("sil", tube(P, [x, y - 1.6, z], [x, y + 1.6, z], r, 48));
    path("nf lo", poly(ring3([x, y + 1.6, z], [0, 1, 0], r - 4, 40).map((q) => P(...q))));
    const sp = [];
    for (let k = 0; k < 8; k++) { const t = (k / 8) * Math.PI * 2; sp.push("M" + P(x, y + 1.6, z).join(",") + "L" + P(x + (r - 4) * Math.cos(t), y + 1.6, z + (r - 4) * Math.sin(t)).join(",")); }
    path("nf lo", sp.join(""));
    path("sil", tube(P, [x, y + 1.6, z], [x, y + 3, z], 2.5, 12));
  };
  wheel(0, -RY, RW, RW);
  path("sil", tube(P, [0, -RY, RW], [0, RY, RW], 1.6));
  const [br, bi] = rings(-2, -11, 5, 11, 3, 1.2);
  put(solid(g), prism(P, front, br, bi, 16, 40));
  const [sr, si] = rings(4, -11, 28, 11, 6, 2);
  put(solid(g), prism(P, front, sr, si, 14, 20));
  path("sil", tube(P, [26, 0, 17], [CX + 2, 0, 22], 2.6));
  path("sil", tube(P, [CX + 2, 0, 22], [CX, 0, CZ], 2.6));
  wheel(0, RY, RW, RW);
  path("sil", tube(P, [FX, -4, FR], [CX + 1, -4, 40], 1.6));
  wheel(FX, 0, FR, FR);
  path("sil", tube(P, [FX, 4, FR], [CX + 1, 4, 40], 1.6));
  const armF = path("sil"), gripF = path("sil");
  path("sil", tube(P, [CX, -6, CZ], [CX, 6, CZ], 4, 20));
  const armN = path("sil hi"), gripN = path("sil hi");
  const th = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const a = Math.round(th.x * 100) / 100;
    if (a === last) return;
    last = a;
    const c = Math.cos(a * Math.PI / 180) * CL, s = Math.sin(a * Math.PI / 180) * CL;
    armF.setAttribute("d", tube(P, [CX, -7, CZ], [CX + c, -7, CZ + s], 1.6));
    gripF.setAttribute("d", tube(P, [CX + c, -7, CZ + s], [CX + c, -15, CZ + s], 2.2));
    armN.setAttribute("d", tube(P, [CX, 7, CZ], [CX + c, 7, CZ + s], 1.6));
    gripN.setAttribute("d", tube(P, [CX + c, 7, CZ + s], [CX + c, 15, CZ + s], 2.2));
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);
  const o = P(CX, 0, CZ), e1 = P(CX + 1, 0, CZ), e2 = P(CX, 0, CZ + 1);
  const ex = [e1[0] - o[0], e1[1] - o[1]], ez = [e2[0] - o[0], e2[1] - o[1]], det = ex[0] * ez[1] - ex[1] * ez[0];
  function aim(p) {
    let deg = null, d = 0;
    if (p) {
      const dx = p[0] - o[0], dy = p[1] - o[1];
      const u = (dx * ez[1] - dy * ez[0]) / det, w = (ex[0] * dy - ex[1] * dx) / det;
      d = Math.hypot(u, w);
      if (d > 4 && d < 70) deg = Math.atan2(w, u) * 180 / Math.PI;
    }
    const goal = deg ?? REST;
    th.t = th.x + wrap(goal - th.x);
    read.textContent = deg == null ? "rest" : Math.round(clamp(40 + d * 1.2, 40, 120)) + " rpm";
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
  name: "handcycle",
  means: "A handcycle: the hand cranks on top of the fork turn to point at the pointer; the farther it is, the higher the cadence.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[287, 140], [269, 71], [269, 172], null],
  mount,
});

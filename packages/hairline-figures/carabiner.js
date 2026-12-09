/**
 * Carabiner: a rounded loop of bar stood on end, its spring gate closing the
 * straight side. The pointer pulls the gate: it swings in on its hinge toward
 * the pointer, on a spring, as far as the gate will go. At rest the gate stands
 * just ajar, bright. The slider is how quickly it follows.
 *
 * The pattern: one continuous angle; the hit solves the pointer onto the
 * carabiner's own plane through the still camera, never the moving gate.
 */
const {
  Cam, clamp, fillet, fit, poly, proj, rrect, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const W = 54, H = 96, RAD = 24, BAR = 3.6, T = 2.6, PHI = -0.42, MAX = 40, REST = 7;
const HU = W, HV = RAD + 2, NV = H - RAD - 2, GL = NV - HV;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.55);
  const ca = Math.cos(PHI), sa = Math.sin(PHI), cu = W / 2;
  const Wp = (u, v, w) => [(u - cu) * ca - w * sa, (u - cu) * sa + w * ca, v];
  fit(C, [Wp(-BAR, -BAR, 0), Wp(W + BAR, -BAR, 0), Wp(-BAR, H + BAR, 0), Wp(W + BAR, H + BAR, 0)], 200, 164);
  const P = proj(C), at = (w) => ([u, v]) => P(...Wp(u, v, w));
  const g = mk("g", {}, svg);
  // the body: the loop's centreline offset both ways, open where the gate goes
  const cl = rrect(0, 0, W, H, RAD, 10);
  const out = cl.map((q) => [q.u + q.nu * BAR, q.v + q.nv * BAR]), inn = cl.map((q) => [q.u - q.nu * BAR, q.v - q.nv * BAR]);
  const body = fillet(out.concat(inn.reverse()), out.concat(inn).map(() => 1.2), 2);
  mk("path", { class: "sil", d: poly(body.map(at(-T))) }, g);
  mk("path", { class: "sil", d: poly(body.map(at(T))) }, g);
  mk("path", { class: "nf lo", d: poly(cl.map((q) => [q.u - q.nu * (BAR - 1.4), q.v - q.nv * (BAR - 1.4)]).slice(2, -2).map(at(T))).replace(/Z$/, "") }, g);
  const gb = mk("path", { class: "sil" }, g), gf = mk("path", { class: "sil hi" }, g);

  const a = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const deg = Math.round(a.x * 10) / 10;
    if (deg === last) return;
    last = deg;
    const r = (deg * Math.PI) / 180, du = -Math.sin(r), dv = Math.cos(r), pu = dv, pv = -du, hw = BAR * 0.8;
    const pts = [[-2, -hw], [GL + 1, -hw], [GL + 1, hw], [-2, hw]].map(([t, s]) => [HU + du * t + pu * s, HV + dv * t + pv * s]);
    const gate = fillet(pts, [1.2, 1.2, 1.2, 1.2], 3);
    gb.setAttribute("d", poly(gate.map(at(-T))));
    gf.setAttribute("d", poly(gate.map(at(T))));
  }
  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);

  // the pointer onto the plane w = 0, solved from three projected points
  const o = at(0)([0, 0]), eu = at(0)([1, 0]), ev = at(0)([0, 1]);
  const A = eu[0] - o[0], Bq = ev[0] - o[0], Cq = eu[1] - o[1], D = ev[1] - o[1], det = A * D - Bq * Cq;
  function aim(p) {
    let tgt = null;
    if (p) {
      const X = p[0] - o[0], Y = p[1] - o[1], u = (X * D - Bq * Y) / det, v = (A * Y - Cq * X) / det;
      if (Math.hypot(u - cu, v - H / 2) < 90) tgt = clamp((Math.atan2(HU - u, v - HV) * 180) / Math.PI, 0, MAX);
    }
    a.t = tgt ?? REST;
    const gap = 2 * GL * Math.sin((a.t * Math.PI) / 360) * 0.6;
    read.textContent = tgt === null ? "rest" : Math.round(gap) + " mm";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { a.k = 100 * v; a.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "carabiner",
  means: "A carabiner stood on end: its spring gate swings in on the hinge toward the pointer, and the gap opens.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[215, 150], [170, 110], [245, 190], null],
  mount,
});

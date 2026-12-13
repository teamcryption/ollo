/**
 * Jammer arms: a base plate, two uprights under a crossbar, and two long
 * lever arms pivoting low on the uprights, each ending in a hanging handle
 * with a weight plate loaded on its horn. The pointer is where the press
 * goes: the arm on its side swings out toward it, the other a little. At rest
 * the arms stand slightly splayed, the near one bright. The slider is the
 * swing.
 *
 * The pattern: a continuous swing (terrain's spring, one per arm); the hit
 * is on the ground plane, which never moves.
 */
const {
  Cam, clamp, fit, hull, poly, proj, rings, prism, facing, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ROT = (-30 * Math.PI) / 180, YU = 20, PZ = 14, LEN = 92, EL = (26 * Math.PI) / 180, EYE = [0.612, 0.612, 0.5], REST = { n: 12, f: 6 };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gain = value;
  const C = Cam(45, 0.5, 1.85);
  const ca = Math.cos(ROT), sa = Math.sin(ROT), R = (p) => [p[0] * ca - p[1] * sa, p[0] * sa + p[1] * ca, p[2]];
  fit(C, [[-12, -30, 0], [18, 30, 0], [-12, 30, 0], [18, -30, 0], [5, 0, 92], [88, -70, 60], [88, 70, 60], [92, 0, 30]].map(R), 200, 168);
  const P0 = proj(C), front = facing(C), P = (x, y, z) => P0(...R([x, y, z]));
  const g = mk("g", {}, svg);

  function frameOf(d) {
    const z = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    let u = [d[1] * z[2] - d[2] * z[1], d[2] * z[0] - d[0] * z[2], d[0] * z[1] - d[1] * z[0]];
    const n = Math.hypot(...u); u = u.map((x) => x / n);
    return [u, [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]]];
  }
  function cyl(a, b, r, n = 22) {
    const d = [0, 1, 2].map((j) => b[j] - a[j]), len = Math.hypot(...d), dn = d.map((x) => x / len), [u, v] = frameOf(dn);
    const ring = (c, rr) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 6.283; return P(...[0, 1, 2].map((j) => c[j] + rr * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
    const end = dot(dn, EYE) > 0 ? b : a;
    return { sil: poly(hull(ring(a, r).concat(ring(b, r)))), crease: poly(ring(end, r * 0.72)) };
  }

  const turn = (ring) => ring.map((q) => ({ ...q, nu: q.nu * ca - q.nv * sa, nv: q.nu * sa + q.nv * ca }));
  const [br, bi] = rings(-12, -30, 18, 30, 6, 2).map(turn);
  put(solid(g), prism(P, front, br, bi, 0, 4));
  const arm = (s) => ({ s, up: solid(g), beam: solid(g), handle: solid(g), horn: solid(g), plate: solid(g) });
  const far = arm(-1);
  put(far.up, cyl([3, -YU, 4], [3, -YU, 90], 3));
  const bar = solid(g);
  put(bar, cyl([3, -YU - 3, 88], [3, YU + 3, 88], 2.6));
  const near = arm(1);
  put(near.up, cyl([3, YU, 4], [3, YU, 90], 3));
  // the far arm's moving parts sit behind the crossbar and near upright
  [far.beam, far.handle, far.horn, far.plate].forEach((p) => g.insertBefore(p.g, bar.g));

  const yaw = { n: spring(REST.n), f: spring(REST.f) };
  let last = "";
  function drawArm(a, deg) {
    const ps = (deg * Math.PI) / 180, s = a.s, d = [Math.cos(EL) * Math.cos(ps), s * Math.cos(EL) * Math.sin(ps), Math.sin(EL)];
    const p0 = [6, s * YU, PZ], at = (t) => p0.map((v, j) => v + d[j] * t), end = at(LEN), hs = at(LEN * 0.8);
    put(a.beam, cyl(p0, end, 2.6, 14));
    put(a.handle, cyl([end[0], end[1], end[2] + 2], [end[0] + 2, end[1], end[2] - 13], 2.2, 14));
    put(a.horn, cyl(hs, [hs[0], hs[1] + s * 14, hs[2]], 1.8, 12));
    put(a.plate, cyl([hs[0], hs[1] + s * 5, hs[2]], [hs[0], hs[1] + s * 8.5, hs[2]], 13, 32));
  }
  function draw() {
    const key = yaw.n.x.toFixed(2) + "," + yaw.f.x.toFixed(2);
    if (key === last) return;
    last = key;
    drawArm(near, yaw.n.x);
    drawArm(far, yaw.f.x);
  }

  const B = register(stage, (dt) => { const a = stepS(yaw.n, dt), b = stepS(yaw.f, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function aim(w) {
    let side = 1;
    if (!w) { yaw.n.t = REST.n; yaw.f.t = REST.f; read.textContent = "rest"; }
    else {
      side = w[1] >= 0 ? 1 : -1;
      const d = Math.hypot(w[0] - 80, w[1] - side * 50), f = d < 20 ? 1 : Math.max(0.31, 1 - ((d - 20) / 70) * 0.69);
      const mine = side > 0 ? yaw.n : yaw.f, other = side > 0 ? yaw.f : yaw.n;
      mine.t = clamp(6 + 26 * f * gain, 4, 32); other.t = clamp(4 + 6 * f, 4, 12);
      read.textContent = Math.round(mine.t) + "°";
    }
    near.beam.sil.classList.toggle("hi", side > 0);
    far.beam.sil.classList.toggle("hi", side < 0);
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const u = unproj(C, p[0], p[1], 0), w = [u[0] * ca + u[1] * sa, -u[0] * sa + u[1] * ca]; aim(w[0] < -30 || w[0] > 130 || Math.abs(w[1]) > 100 ? null : w); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { gain = v; }, destroy: bag.dispose };
}

hairline({
  name: "jammerarms",
  means: "Jammer arms on a rack: the loaded lever arm on the pointer's side swings out toward it, the other only a little.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.2],
  tour: [[245, 200], [150, 290], [220, 250], null],
  mount,
});

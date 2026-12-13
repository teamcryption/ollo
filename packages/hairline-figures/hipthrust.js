/**
 * Hip thrust bench: a long base, a back pad on a post at one end, a tilted
 * foot plate at the other, and between them a round hip pad on two lever
 * arms, a weight plate loaded on each arm's horn. The pointer is the push:
 * the hip pad lifts toward it on its arms, higher the nearer it is. At rest
 * the arms sit a little raised, the hip pad bright. The slider is the lift.
 *
 * The pattern: a continuous lift (terrain's spring, on an angle); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, clamp, fit, hull, poly, proj, rings, prism, facing, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 112, PX = 26, PZ = 15, ARM = 46, YA = 22, EYE = [0.612, 0.612, 0.5], REST = 13;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gain = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[0, -34, 0], [L, 34, 0], [L, -34, 0], [0, 34, 0], [10, 0, 52], [PX + ARM * 0.77, 0, PZ + ARM * 0.64 + 18], [PX + ARM * 0.77, 34, PZ + ARM * 0.64 + 14]], 200, 170);
  const P = proj(C), front = facing(C);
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
  function slab(c, U, V, N, hu, hv, hn, r, b) {
    if (dot(N, EYE) < 0) N = N.map((x) => -x);
    const pt = (q, o) => P(...[0, 1, 2].map((j) => c[j] + q.u * U[j] + q.v * V[j] + o * N[j]));
    const R = rrect(-hu, -hv, hu, hv, r, 4), I = rrect(-hu + b, -hv + b, hu - b, hv - b, r - b, 4);
    return { sil: poly(hull(R.map((q) => pt(q, hn)).concat(R.map((q) => pt(q, -hn))))), crease: poly(I.map((q) => pt(q, hn))) };
  }

  const [br, bi] = rings(0, -16, L, 16, 6, 2);
  put(solid(g), prism(P, front, br, bi, 0, 4));
  put(solid(g), cyl([PX, -YA, 4], [PX, -YA, PZ + 2], 2.4));
  put(solid(g), cyl([12, 0, 4], [12, 0, 34], 3));
  put(solid(g), slab([12, 0, 40], [0.94, 0, 0.34], [0, 1, 0], [-0.34, 0, 0.94], 9, 21, 3, 4, 1.6));
  const farArm = solid(g), farHorn = solid(g), farPlate = solid(g), roller = solid(g);
  roller.sil.classList.add("hi");
  put(solid(g), slab([L - 12, 0, 13], [0.64, 0, 0.77], [0, 1, 0], [-0.77, 0, 0.64], 13, 17, 1.2, 3, 1.4));
  const nearArm = solid(g);
  put(solid(g), cyl([PX, YA, 4], [PX, YA, PZ + 2], 2.4));
  const nearHorn = solid(g), nearPlate = solid(g);

  const th = spring(REST);
  let last = NaN;
  function draw() {
    const a = th.x;
    if (a === last) return;
    last = a;
    const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180), ex = PX + ARM * c, ez = PZ + ARM * s;
    put(farArm, cyl([PX - 3 * c, -YA, PZ - 3 * s], [ex, -YA, ez], 2.2, 12));
    put(nearArm, cyl([PX - 3 * c, YA, PZ - 3 * s], [ex, YA, ez], 2.2, 12));
    put(roller, cyl([ex, -YA + 3, ez + 5], [ex, YA - 3, ez + 5], 6.5, 28));
    put(farHorn, cyl([ex, -YA, ez], [ex, -YA - 12, ez], 2));
    put(nearHorn, cyl([ex, YA, ez], [ex, YA + 12, ez], 2));
    put(farPlate, cyl([ex, -YA - 5, ez], [ex, -YA - 8, ez], 12, 32));
    put(nearPlate, cyl([ex, YA + 5, ez], [ex, YA + 8, ez], 12, 32));
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  const rise = (a) => ARM * Math.sin((a * Math.PI) / 180) - ARM * Math.sin((REST * Math.PI) / 180);
  function aim(w) {
    if (!w) { th.t = REST; read.textContent = "rest"; }
    else {
      const d = Math.hypot(w[0] - (PX + ARM * 0.95), w[1]), f = d < 20 ? 1 : Math.max(0.31, 1 - ((d - 20) / 60) * 0.69);
      th.t = clamp(REST + 30 * f * gain, REST, 46);
      read.textContent = Math.round(rise(th.t)) + " cm";
    }
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const w = unproj(C, p[0], p[1], 0), d = Math.hypot(w[0] - 60, w[1]); aim(d > 100 ? null : w); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { gain = v; }, destroy: bag.dispose };
}

hairline({
  name: "hipthrust",
  means: "A hip thrust bench: the round hip pad lifts toward the pointer on its loaded lever arms, higher the nearer it is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.4],
  tour: [[220, 160], [150, 200], [280, 230], null],
  mount,
});

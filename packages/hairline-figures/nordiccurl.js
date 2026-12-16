/**
 * Nordic curl bench: a long base, a kneeling pad on a post, a pair of ankle
 * rollers stacked on an upright at the back, and a torso pad hinged at the
 * front of the kneeling pad. The pointer is where the body leans: the torso
 * pad lowers toward it, further the nearer it is. At rest the pad stands
 * tilted up, bright. The slider is how far it lowers.
 *
 * The pattern: a continuous tilt (terrain's spring, on an angle); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, clamp, fit, hull, poly, proj, rings, prism, facing, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HX = 40, HZ = 25, LEN = 58, EYE = [0.612, 0.612, 0.5], REST = 54;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gain = value;
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-22, -16, 0], [104, 16, 0], [104, -16, 0], [-22, 16, 0], [HX - LEN * 0.53, 0, HZ + LEN * 0.85 + 4], [HX - LEN, 16, HZ + 8]], 200, 168);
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

  const [br, bi] = rings(30, -15, 106, 15, 6, 2);
  put(solid(g), prism(P, front, br, bi, 0, 4));
  put(solid(g), cyl([HX + 2, 0, 4], [HX + 2, 0, HZ - 2], 2.6));
  const torso = solid(g);
  torso.sil.classList.add("hi");
  put(solid(g), cyl([HX, -13, HZ], [HX, 13, HZ], 2.2, 14));
  put(solid(g), cyl([64, 0, 4], [64, 0, 19], 3.4));
  put(solid(g), slab([63, 0, 22.5], [1, 0, 0], [0, 1, 0], [0, 0, 1], 22, 14, 3, 5, 1.8));
  put(solid(g), cyl([98, 0, 4], [98, 0, 40], 2.8));
  put(solid(g), cyl([98, -15, 23], [98, 15, 23], 5.2, 26));
  put(solid(g), cyl([98, -15, 36], [98, 15, 36], 5.2, 26));

  const al = spring(REST);
  let last = NaN;
  function draw() {
    if (al.x === last) return;
    last = al.x;
    const a = (al.x * Math.PI) / 180, U = [-Math.cos(a), 0, Math.sin(a)], N = [Math.sin(a), 0, Math.cos(a)];
    const c = [HX + U[0] * (LEN / 2 + 2) + N[0] * 3, 0, HZ + U[2] * (LEN / 2 + 2) + N[2] * 3];
    put(torso, slab(c, U, [0, 1, 0], N, LEN / 2, 15, 3, 5, 1.8));
  }

  const B = register(stage, (dt) => { const m = stepS(al, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(w) {
    if (!w) { al.t = REST; read.textContent = "rest"; }
    else {
      const d = Math.hypot(w[0] - 10, w[1]), f = d < 18 ? 1 : Math.max(0.31, 1 - ((d - 18) / 60) * 0.69);
      al.t = clamp(REST + 6 - 56 * f * gain, 4, 62);
      read.textContent = Math.round(al.t) + "°";
    }
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const w = unproj(C, p[0], p[1], 0), d = Math.hypot(w[0] - 40, w[1]); aim(d > 95 ? null : w); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { gain = v; }, destroy: bag.dispose };
}

hairline({
  name: "nordiccurl",
  means: "A Nordic curl bench: the torso pad, hinged at the knees, lowers toward the pointer, further the nearer it is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.2],
  tour: [[150, 170], [200, 200], [280, 230], null],
  mount,
});

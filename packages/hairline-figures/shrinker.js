/**
 * Shrinker stretcher: a floor stand, a column, a C-shaped head with a fixed
 * lower jaw and a plunging upper jaw, an angle strip lying in the jaws with
 * its lip hanging in front, and a foot pedal at the base. The pointer's place
 * across the frame is how far the pedal is pressed: the pedal drops and the
 * bright upper jaw comes down to bite the flange. At rest the pedal is up and
 * the jaw open. The slider is how quickly the pedal follows.
 *
 * The pattern: a continuous input on a spring; the hit is the pointer's screen
 * x, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const REST = 0.15, PL = 30, P0 = 0.28, P1 = -0.16, JAW = 69.2, OPEN = 12;

function tubeRings(A, B, R, n = 20) {
  const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], L = Math.hypot(...d), e = d.map((x) => x / L);
  const ref = Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [e[1] * ref[2] - e[2] * ref[1], e[2] * ref[0] - e[0] * ref[2], e[0] * ref[1] - e[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (c) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [0, 1, 2].map((j) => c[j] + R * (Math.cos(t) * u[j] + Math.sin(t) * v[j])); });
  return [ring(A), ring(B)];
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-36, -4, 69], [36, 14, 69], [36, 14, 58], [-36, -4, 58], [-20, -20, 0], [20, 20, 0], [-14, -12, 92], [14, 6, 92], [7, 40, 16], [-7, 36, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (s, x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const tube = (s, A, B, R, cr) => {
    const [ra, rb] = tubeRings(A, B, R), pa = ra.map((q) => P(...q)), pb = rb.map((q) => P(...q));
    const near = A[0] + A[1] + 2 * A[2] > B[0] + B[1] + 2 * B[2] ? pa : pb;
    put(s, { sil: poly(hull(pa.concat(pb))), crease: cr ? poly(near) : "" });
  };

  box(solid(g), -20, -20, 20, 20, 0, 5, 5, 1.6);
  put(solid(g), prism(P, front, circ(5, 32), null, 5, 50));
  box(solid(g), -14, -12, 14, 10, 50, 62, 3, 1.2);
  box(solid(g), -14, -12, 14, -6, 62, 92, 2, 0.8);
  box(solid(g), -10, -4, 10, 4, 62, 68, 1.5, 0.8);
  box(solid(g), -28, -4, 28, 14, 68, 69.2, 1.5, 0.8);
  box(solid(g), -28, 13, 28, 14.2, 58, 68, 0.5, 0.25);
  const plunger = solid(g), jaw = solid(g);
  jaw.sil.classList.add("hi");
  box(solid(g), -14, -12, 14, 1, 84, 92, 2, 0.8);
  const arm = solid(g), pad = solid(g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const t = sp.x;
    if (t === last) return;
    last = t;
    const jz = JAW + OPEN * (1 - t), p = lerp(P0, P1, t);
    put(plunger, prism(P, front, circ(2.6, 20).map((q) => ({ ...q, v: q.v - 3 })), null, jz + 6, 84));
    box(jaw, -10, -4, 10, 9, jz, jz + 6, 1.5, 0.8);
    const end = [0, 6 + PL * Math.cos(p), 8 + PL * Math.sin(p)];
    tube(arm, [0, 4, 8], end, 2, false);
    tube(pad, [-7, end[1], end[2]], [7, end[1], end[2]], 3, true);
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    sp.t = p ? clamp((p[0] - 90) / 220, 0, 1) : REST;
    read.textContent = p ? Math.round(((P0 - P1) * sp.t * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * clamp(v, 0.3, 3); sp.c = 18 * Math.sqrt(clamp(v, 0.3, 3)); }, destroy: bag.dispose };
}

hairline({
  name: "shrinker",
  means: "A shrinker stretcher: the foot pedal drops as far as the pointer says and the bright upper jaw comes down to bite the flange.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[160, 266], [211, 81], [176, 82], null],
  mount,
});

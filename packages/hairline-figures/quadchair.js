/**
 * Quadriceps chair: a padded bench on four legs with an upright back, and a
 * leg-extension lever hinged at the front of the seat, a roller pad across
 * its foot. The pointer is where the shin should go: the lever swings the pad
 * up toward it on a spring, as far as the slider allows. At rest the pad
 * hangs just forward of the seat, bright. Read-out: the lever's angle.
 *
 * The pattern: a continuous aim in the lever's own vertical plane, solved
 * against the hinge, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const VW = [0.612, 0.612, 0.5], PV = [14, 16, 30], ARM = 26, REST = 14;

/** A round rod from a to b: the hull of its two end rings, the near cap as its crease. */
function rod(P, a, b, r, n = 20) {
  const d = [0, 1, 2].map((j) => b[j] - a[j]), L = Math.hypot(...d) || 1, e = d.map((x) => x / L);
  const f = Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  let u = cr(e, f); const un = Math.hypot(...u); u = u.map((x) => x / un); const v = cr(e, u);
  const ring = (c) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
  const A = ring(a), B = ring(b), nearB = e[0] * VW[0] + e[1] * VW[1] + e[2] * VW[2] > 0;
  return { sil: poly(hull(A.concat(B))), crease: poly(nearB ? B : A) };
}
/** The pointer in the vertical plane through Q along e1: [along e1, up]. */
function aim(P, Q, e1, p) {
  const o = P(...Q), a = P(Q[0] + e1[0], Q[1] + e1[1], Q[2]), b = P(Q[0], Q[1], Q[2] + 1);
  const s1 = [a[0] - o[0], a[1] - o[1]], s2 = [b[0] - o[0], b[1] - o[1]], dx = p[0] - o[0], dy = p[1] - o[1];
  const det = s1[0] * s2[1] - s1[1] * s2[0];
  return [(dx * s2[1] - dy * s2[0]) / det, (s1[0] * dy - s1[1] * dx) / det];
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-34, -14, 0], [44, 18, 0], [-34, 14, 0], [44, -12, 0], [-32, -12, 72], [-26, 12, 72], [48, 16, 42]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  for (const [x, y] of [[-28, -10], [6, -10], [-28, 10], [6, 10]]) put(solid(g), rod(P, [x, y, 0], [x, y, 27], 1.8, 12));
  const [sr, si] = rings(-33, -13, 12, 13, 4, 1.4);
  put(solid(g), prism(P, front, sr, si, 26, 33));
  const [br, bi] = rings(-33, -12, -26, 12, 3, 1.2);
  put(solid(g), prism(P, front, br, bi, 33, 72));
  const pad = solid(g), arm = solid(g), hub = solid(g);
  pad.sil.classList.add("hi");
  put(hub, rod(P, [PV[0], 12, PV[2]], [PV[0], 18.5, PV[2]], 3.6));
  const ang = spring(REST);
  let last = NaN, over = false;

  function draw(a) {
    if (Math.abs(a - last) < 0.01) return;
    last = a;
    const t = (a * Math.PI) / 180, ex = PV[0] + ARM * Math.sin(t), ez = PV[2] - ARM * Math.cos(t);
    put(pad, rod(P, [ex, -11, ez], [ex, 17, ez], 4.6, 24));
    put(arm, rod(P, [PV[0], PV[1], PV[2]], [ex, PV[1], ez], 1.7, 12));
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(ang.x); return m; });
  bag.add(B.unregister);

  function move(p) {
    const [al, be] = aim(P, PV, [1, 0, 0], p), r = Math.hypot(al, be);
    over = r < 56 && al > -4;
    ang.t = over ? clamp((Math.atan2(al, -be) * 180) / Math.PI, 0, top) : REST;
    read.textContent = over ? Math.round(ang.t) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move, leave: () => { over = false; ang.t = REST; read.textContent = "rest"; B.wake(); } }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  read.textContent = "rest";
  return { set: (v) => { top = v; }, destroy: bag.dispose };
}

hairline({
  name: "quadchair",
  means: "A quadriceps chair: the lever swings its shin pad up toward the pointer, as far as the slider lets it reach.",
  rules: [1, 3, 5, 8],
  range: [45, 90, 105],
  tour: [[237, 232], [255, 209], [220, 262], null],
  mount,
});

/**
 * Sphygmograph: the pulse writer that straps to the wrist, a long splint with
 * a clockwork box at one end, a fine stylus lever on a pivot post, and an
 * upright smoked plate the stylus writes on. The pointer is the pulse: the
 * nearer it comes to the stylus, the higher the lever lifts on a spring and
 * the taller and quicker the trace on the plate. At rest the lever lies low
 * on a calm two-beat trace. The slider is the lever's lift.
 *
 * The pattern: a continuous lift (a spring on one angle); the hit is on the
 * floor's plane, which never moves.
 */
const { Cam, circ, clamp, fit, facing, lerp, open, poly, prism, proj, rings, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const PIV = [-10, 0, 22], LEN = 56, LOW = -0.25, REST = -0.19, X0 = 22, X1 = PIV[0] + LEN * Math.cos(REST);
const LEVER = [[0, 1.8], [2.5, 1.2], [44, 0.75], [LEN, 0.45]];
const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
const nrm = (p) => { const L = Math.hypot(...p) || 1; return p.map((x) => x / L); };
/** A turned solid: stations [t, r] along e from c. Returns its outline and the front arc of any station. */
function lathe(P, c, e, prof, n = 28) {
  const u = nrm(cr(e, Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), v = cr(e, u);
  const rs = prof.map(([t, r]) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, q = (j) => c[j] + e[j] * t + r * (Math.cos(a) * u[j] + Math.sin(a) * v[j]);
    return P(q(0), q(1), q(2));
  }));
  const p0 = P(...c), p1 = P(c[0] + e[0], c[1] + e[1], c[2] + e[2]);
  let ax = [p1[0] - p0[0], p1[1] - p0[1]]; const al = Math.hypot(...ax);
  ax = al < 1e-3 ? [0, -1] : [ax[0] / al, ax[1] / al];
  const nx = [-ax[1], ax[0]], d = (s, w) => s[0] * w[0] + s[1] * w[1];
  const ext = rs.map((r) => { let L = 0, R = 0; r.forEach((s, i) => { if (d(s, nx) > d(r[L], nx)) L = i; if (d(s, nx) < d(r[R], nx)) R = i; }); return [L, R]; });
  const arc = (k, sgn) => {
    const r = rs[k], [i, j] = sgn > 0 ? ext[k] : [ext[k][1], ext[k][0]], A = [], B = [];
    for (let q = i; ; q = (q + 1) % n) { A.push(r[q]); if (q === j) break; }
    for (let q = i; ; q = (q - 1 + n) % n) { B.push(r[q]); if (q === j) break; }
    const m = (X) => X.reduce((s, p) => s + d(p, ax), 0) / X.length;
    return sgn * (m(A) - m(B)) > 0 ? A : B;
  };
  const N = rs.length - 1, out = [];
  for (let k = 0; k < N; k++) out.push(rs[k][ext[k][0]]);
  out.push(...arc(N, 1));
  for (let k = N - 1; k > 0; k--) out.push(rs[k][ext[k][1]]);
  out.push(...arc(0, -1));
  return { sil: poly(out), front: (k) => arc(k, -1) };
}

/** One beat: a sharp upstroke, a fall and the small dicrotic bump; t in [0, 1). */
const beat = (t) => (t < 0.12 ? t / 0.12 : Math.exp(-(t - 0.12) * 3.4) * (1 + 0.3 * Math.exp(-(((t - 0.5) / 0.07) ** 2))));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;
  const C = Cam(45, 0.5, 2.85);
  fit(C, [[-46, -12, 0], [54, 12, 0], [54, -12, 0], [-46, 12, 0], [50, -5, 27], [-40, -9, 22]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const blk = (x0, y0, x1, y1, z0, z1, r, b) => { const [a, i] = rings(x0, y0, x1, y1, r, b); return put(solid(g), prism(P, front, a, i, z0, z1)); };
  blk(-46, -12, 54, 12, 0, 3, 7, 1.8);
  blk(-40, -9, -14, 9, 3, 17, 3, 1.1);
  put(solid(g), prism(P, front, circ(2.2, 20).map((q) => ({ ...q, u: q.u - 27 })), null, 17, 21));
  blk(-28.5, -0.7, -25.5, 0.7, 21, 25, 0.6, 0.25);
  blk(-12.5, -2, -7.5, 2, 3, 23, 1.2, 0.5);
  blk(18, -5, 52, -3, 3, 27, 1, 0.4);
  const trace = mk("path", { class: "nf lo" }, g), lever = mk("path", { class: "sil hi" }, g);
  const a = spring(REST);
  let last = "", bpm = 60, over = false;

  function draw() {
    const key = a.x.toFixed(4) + "," + bpm;
    if (key === last) return;
    last = key;
    lever.setAttribute("d", lathe(P, PIV, [Math.cos(a.x), 0, Math.sin(a.x)], LEVER).sil);
    const zt = PIV[2] + LEN * Math.sin(a.x), z0 = 5, k = Math.max(1, Math.round(bpm / 30));
    const per = (X1 - X0) / (k + 0.12), pts = [];
    for (let x = X0; x <= X1 + 1e-6; x += 0.5) pts.push(P(x, -2.9, z0 + (zt - z0) * beat(((x - X0) / per) % 1)));
    trace.setAttribute("d", open(pts));
  }
  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(n) {
    a.t = n == null ? REST : lerp(LOW + 0.03, Math.min(LOW + 0.24 * lift, 0.04), n);
    bpm = n == null ? 60 : Math.round(60 + 60 * n);
    read.textContent = n == null ? "rest" : bpm + " bpm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (q) => {
      const [x, y] = unproj(C, q[0], q[1], 0), d = Math.hypot(x - X1, y);
      over = d < 70;
      set(over ? clamp(1.2 - d / 50, 0, 1) : null);
    },
    leave: () => { over = false; set(null); },
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  draw();
  return { set: (v) => { lift = v; }, destroy: bag.dispose };
}

hairline({
  name: "sphygmograph",
  means: "A wrist sphygmograph: its stylus lever lifts as the pointer nears and writes a taller, quicker pulse on the plate.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[281, 213], [230, 200], [180, 170], null],
  mount,
});

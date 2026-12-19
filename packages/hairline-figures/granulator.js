/**
 * Granulator: an oscillating granulator, a cabinet with a flared hopper on
 * top, the barred rotor rocking between two cheeks under the hopper's throat,
 * and a spoked hand wheel on the rotor's shaft. The pointer drives it: every
 * move rocks the rotor and its wheel back and forth, more strokes the nearer
 * the pointer is to the hopper, on a spring. At rest the rotor stands a
 * little off level. The slider is the swing of each stroke.
 *
 * The pattern: a continuous phase (a spring that pointer travel winds on);
 * the hit is on the floor's plane, which never moves.
 */
const { Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, rrect, ringAt, run, seg, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const ZR = 42, RR = 7, REST = 0.3, NB = 5;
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
  return { sil: poly(out), hull: poly(hull(rs.flat())), front: (k) => arc(k, -1) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let swing = value;
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[-20, -16, 0], [20, 16, 0], [20, -16, 0], [-20, 16, 0], [-22, -20, 75], [22, 20, 75], [22, -20, 75], [-22, 20, 75], [0, 19, 30]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const blk = (x0, y0, x1, y1, z0, z1, r, b) => { const [a, i] = rings(x0, y0, x1, y1, r, b); return put(solid(g), prism(P, front, a, i, z0, z1)); };
  blk(-20, -16, 20, 16, 0, 34, 4, 1.4);
  blk(-10, -15, 10, -13, 34, 50, 1, 0.4);
  const rotor = mk("g", {}, g), bars = Array.from({ length: NB + 1 }, () => mk("path", { class: "sil" }, rotor));
  blk(-10, 13, 10, 15, 34, 50, 1, 0.4);
  // the hopper: a small foot on the cheeks, a wide mouth
  const foot = rrect(-10, -13, 10, 13, 3, 6), top = rrect(-22, -20, 22, 20, 5, 6), inner = rrect(-20.6, -18.6, 20.6, 18.6, 3.6, 6);
  const hop = solid(g);
  put(hop, { sil: poly(hull(ringAt(P, foot, 50).concat(ringAt(P, top, 75)))), crease: open(ringAt(P, run(inner, front), 75)) });
  const wheel = mk("path", { class: "sil hi" }, g), spokes = mk("path", { class: "nf" }, g);
  const th = spring(REST);
  let last = NaN, phase = 0, prev = null;

  function draw() {
    if (Math.abs(th.x - last) < 1e-4) return;
    last = th.x;
    const items = [{ x: 0, d: lathe(P, [0, -13, ZR], [0, 1, 0], [[0, 1.8], [26, 1.8]]).sil }];
    for (let k = 0; k < NB; k++) {
      const a = th.x + (k / NB) * Math.PI * 2, x = RR * Math.cos(a), z = ZR + RR * Math.sin(a);
      items.push({ x, d: lathe(P, [x, -13, z], [0, 1, 0], [[0, 1.1], [26, 1.1]]).sil });
    }
    items.sort((p, q) => p.x - q.x).forEach((it, i) => bars[i].setAttribute("d", it.d));
    wheel.setAttribute("d", lathe(P, [0, 16, ZR], [0, 1, 0], [[0, 11], [2.2, 11]]).hull);
    const at = (r, a) => P(r * Math.cos(a), 18.2, ZR + r * Math.sin(a));
    let d = "";
    for (let k = 0; k < 4; k++) d += seg(at(2.2, th.x + (k * Math.PI) / 2), at(9.2, th.x + (k * Math.PI) / 2));
    const rim = [], hub = [];
    for (let i = 0; i <= 32; i++) { const a = (i / 32) * Math.PI * 2; rim.push(at(9.2, a)); hub.push(at(2.2, a)); }
    spokes.setAttribute("d", d + poly(rim) + poly(hub));
  }
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function stroke(n, moved) {
    phase += moved * (0.04 + 0.22 * n);
    th.t = n == null ? REST : REST + clamp(0.75 * swing, 0.3, 1.2) * Math.sin(phase);
    read.textContent = n == null ? "rest" : Math.round(20 + 100 * n) + " rpm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (q) => {
      const [x, y] = unproj(C, q[0], q[1], 0), d = Math.hypot(x, y);
      const moved = prev ? Math.min(Math.hypot(q[0] - prev[0], q[1] - prev[1]), 40) : 12;
      prev = q;
      if (d > 70) { prev = null; return stroke(null, 0); }
      stroke(clamp(1.25 - d / 50, 0, 1), moved);
    },
    leave: () => { prev = null; stroke(null, 0); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  stroke(null, 0);
  return { set: (v) => { swing = v; }, destroy: bag.dispose };
}

hairline({
  name: "granulator",
  means: "An oscillating granulator: each pointer move rocks its barred rotor and wheel, more strokes the nearer it comes to the hopper.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[217, 275], [192, 228], [250, 250], null],
  mount,
});

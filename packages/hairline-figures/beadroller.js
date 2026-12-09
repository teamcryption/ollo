/**
 * Bead roller: a cast column on a foot, two arms reaching out of it, a pair of
 * dies at their tips with a sheet running between them, and a crank on the
 * column's face turning the upper shaft. The pointer's place across the frame
 * is how far the crank has turned: the dies roll, the sheet feeds through and
 * the bright bead grows along it. At rest the crank sits a quarter turn on.
 * The slider is how quickly the crank follows.
 *
 * The pattern: a continuous input on a spring; the hit is the pointer's screen
 * x, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const REST = 0.25, ZS = 38, ZL = 22, DX = -7, CR = 16, FEED = 36;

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
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-40, -30, 30], [-40, 54, 30], [14, -30, 30], [14, 54, 30], [18, -18, 0], [48, 18, 0], [48, -18, 0], [26, -8, 50], [54, 16, 54], [54, -16, 22], [54, 16, 22]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const s = solid(g), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const tube = (s, A, B, R, cr) => {
    const [ra, rb] = tubeRings(A, B, R), pa = ra.map((q) => P(...q)), pb = rb.map((q) => P(...q));
    const near = A[0] + A[1] + 2 * A[2] > B[0] + B[1] + 2 * B[2] ? pa : pb;
    put(s, { sil: poly(hull(pa.concat(pb))), crease: cr ? poly(near) : "" });
  };

  box(18, -18, 48, 18, 0, 6, 4, 1.5);
  box(-4, -5, 34, 5, 18, 26, 2, 0.8);
  tube(solid(g), [DX - 3, 0, ZL], [DX + 3, 0, ZL], 8, true);
  const sheet = solid(g), bead = mk("path", { class: "nf sil hi" }, g);
  const upper = solid(g);
  box(-4, -5, 34, 5, 34, 42, 2, 0.8);
  box(26, -8, 40, 8, 6, 50, 3, 1.2);
  tube(solid(g), [40, 0, ZS], [46, 0, ZS], 2.5, true);
  const arm = solid(g), grip = solid(g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const t = sp.x;
    if (t === last) return;
    last = t;
    const f = t * FEED, a = t * Math.PI * 2;
    const [sr, si] = rings(-40, -30 + f, 14, 18 + f, 2.5, 1);
    put(sheet, prism(P, front, sr, si, 29.6, 30.4));
    bead.setAttribute("d", seg(P(DX - 1.6, 0, 30.6), P(DX - 1.6, f, 30.6)) + seg(P(DX + 1.6, 0, 30.6), P(DX + 1.6, f, 30.6)));
    tube(upper, [DX - 3, 0, ZS], [DX + 3, 0, ZS], 8, true);
    const end = [46, CR * Math.cos(a), ZS + CR * Math.sin(a)];
    tube(arm, [46, 0, ZS], end, 2.2, false);
    tube(grip, end, [54, end[1], end[2]], 2.6, true);
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    sp.t = p ? clamp((p[0] - 90) / 220, 0, 1) : REST;
    read.textContent = p ? Math.round(sp.t * 360) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * clamp(v, 0.3, 3); sp.c = 18 * Math.sqrt(clamp(v, 0.3, 3)); }, destroy: bag.dispose };
}

hairline({
  name: "beadroller",
  means: "A bead roller: the crank turns the dies, the sheet feeds through them and a bright bead rolls along it as far as the pointer goes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[195, 137], [204, 80], [287, 145], null],
  mount,
});

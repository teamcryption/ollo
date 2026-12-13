/**
 * Ektara: a one-string drone from Bengal, a gourd drum with two split bamboo
 * arms rising from its rim to a tuning peg, and one string from the drum to
 * the peg. The pointer is the hand on the neck: the nearer it comes to the
 * string, the harder the arms are squeezed, they bow inward, the string slacks
 * and bends and the pitch drops. At rest the arms bow out a little and the peg
 * is bright. The slider is how quickly the arms follow.
 *
 * The pattern: a continuous squeeze (a spring on one amount); the hit is the
 * instrument's rest axis on screen, which never moves.
 */
const { Cam, clamp, fillet, fit, hull, poly, open, proj, rad, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
function ring(c, ax, r, n = 32) {
  const a = norm(ax), u = norm(cross(a, Math.abs(a[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), v = cross(a, u);
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, c1 = Math.cos(t) * r, s1 = Math.sin(t) * r; return [0, 1, 2].map((j) => c[j] + c1 * u[j] + s1 * v[j]); });
}
const H = [Math.SQRT1_2, -Math.SQRT1_2, 0], D = [Math.SQRT1_2, Math.SQRT1_2, 0], T = rad(24), RD = 19;
const Z0 = RD * Math.sin(T) + 0.5;
/** local (lx across, ly depth, lz up) to world, leaned by T in the screen plane */
const W = (lx, ly, lz) => { const a = lx * Math.cos(T) + lz * Math.sin(T), z = -lx * Math.sin(T) + lz * Math.cos(T); return [a * H[0] + ly * D[0], a * H[1] + ly * D[1], z + Z0]; };
const SREST = 0.15, TOP = 124;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [W(-RD, 0, 0), W(RD, 0, 0), W(-RD - 4, 0, 60), W(RD + 4, 0, 60), W(-12, 0, TOP + 2), W(14, 0, TOP + 4), W(0, -RD, 0), W(0, RD, 0)], 200, 166);
  const P = proj(C), pr = (pts) => pts.map((p) => P(p[0], p[1], p[2]));
  const g = mk("g", {}, svg);
  const axis = norm(W(0, 0, 1).map((x, j) => x - W(0, 0, 0)[j]));
  const drum = solid(g);
  put(drum, { sil: poly(hull(pr(ring(W(0, 0, 0), axis, RD)).concat(pr(ring(W(0, 0, 22), axis, RD))))), crease: poly(pr(ring(W(0, 0, 22), axis, RD - 1.2))) });
  const lip = ring(W(0, 0, 5), axis, RD), c5 = W(0, 0, 5), V = [0.612, 0.612, 0.5];
  const fr = lip.map((q) => (q[0] - c5[0]) * V[0] + (q[1] - c5[1]) * V[1] + (q[2] - c5[2]) * V[2] > 0);
  const st = fr.findIndex((f, i) => f && !fr[(i + fr.length - 1) % fr.length]), run = [];
  for (let i = 0; i < lip.length && fr[(st + i) % lip.length]; i++) run.push(lip[(st + i) % lip.length]);
  mk("path", { class: "nf lo", d: open(pr(run)) }, g);
  const str = mk("path", { class: "nf" }, g);
  const arms = [mk("path", { class: "sil" }, g), mk("path", { class: "sil" }, g)];
  const peg = solid(g), knob = solid(g);
  const pa = norm(W(1, 0, 0).map((x, j) => x - W(0, 0, 0)[j]));
  put(peg, { sil: poly(hull(pr(ring(W(-8, 0, TOP - 3), pa, 1.7, 16)).concat(pr(ring(W(9, 0, TOP - 3), pa, 1.7, 16))))), crease: "" });
  put(knob, { sil: poly(hull(pr(ring(W(9, 0, TOP - 3), pa, 3.4, 20)).concat(pr(ring(W(13, 0, TOP - 3), pa, 3.4, 20))))), crease: poly(pr(ring(W(13, 0, TOP - 3), pa, 2.4, 20))) });
  const sp = spring(SREST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  /** a bamboo strip: the centre line offset either side on screen, rounded */
  function band(pts, w) {
    const L = [], R = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const n = Math.hypot(nx, ny) || 1; nx /= n; ny /= n;
      L.push([p[0] + nx * w, p[1] + ny * w]); R.unshift([p[0] - nx * w, p[1] - ny * w]);
    });
    const pl = L.concat(R);
    return poly(fillet(pl, pl.map(() => w * 0.8)));
  }

  function draw() {
    const s = sp.x;
    if (Math.abs(s - last) < 0.002) return;
    last = s;
    const bow = 6 - 10 * s;
    [-1, 1].forEach((side, k) => {
      const pts = [];
      for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(P(...W(side * (16 * (1 - t) + 1.2 * t + bow * Math.sin(Math.PI * t)), 0, 19 + (TOP - 19) * t))); }
      arms[k].setAttribute("d", band(pts, 2.1));
    });
    const sp2 = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; sp2.push(P(...W(2.4 * s * Math.sin(Math.PI * t), 0, 22 + (TOP - 25) * t))); }
    str.setAttribute("d", open(sp2));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const A = P(...W(0, 0, 0)), Bt = P(...W(0, 0, TOP));
  let over = null;
  function retarget() {
    sp.t = over === null ? SREST : over;
    knob.sil.classList.toggle("hi", over === null);
    peg.sil.classList.toggle("hi", over === null);
    str.classList.toggle("hi", over !== null);
    read.textContent = over === null ? "rest" : Math.round(240 - 90 * over) + " Hz";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const dx = Bt[0] - A[0], dy = Bt[1] - A[1], L2 = dx * dx + dy * dy;
      const t = ((p[0] - A[0]) * dx + (p[1] - A[1]) * dy) / L2, d = Math.abs((p[0] - A[0]) * dy - (p[1] - A[1]) * dx) / Math.sqrt(L2);
      over = t < 0.15 || t > 1.05 || d > 75 ? null : clamp(1 - d / 60, 0, 1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ektara",
  means: "A one-string ektara: the nearer the pointer, the harder its bamboo arms squeeze, the string bends and the pitch drops.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[217, 144], [190, 190], [245, 90], null],
  mount,
});

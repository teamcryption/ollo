/**
 * Banjo clock: a round dial head with a finial, a tapering throat and a
 * square pendulum box on a small bracket, the banjo outline. The pendulum
 * hangs from under the dial through the throat to a round bob in the box's
 * window, and swings on a spring toward the pointer's side, clamped inside
 * the window. At rest it hangs just off plumb. The slider is how far it leans.
 *
 * The pattern: a continuous lean (a spring on an angle); the hit is on the
 * case's front plane, which never moves.
 */
const {
  Cam, clamp, fillet, fit, hull, poly, proj, rad, seg, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const NX = Math.cos(rad(30)), NY = Math.sin(rad(30)), D = 4, PIV = [0, 72], LEN = 52, BOB = 4.4, REST = rad(-2.5), MAX = rad(7);
const W = (u, w, d) => [u * NY + d * NX, -u * NX + d * NY, w];
const rect = (u0, w0, u1, w1, r) => fillet([[u0, w0], [u1, w0], [u1, w1], [u0, w1]], [r, r, r, r]);
const ring = (c, r, n = 40) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [c[0] + r * Math.sin(t), c[1] + r * Math.cos(t)]; });
const shrink = (pts, b) => {
  const cu = pts.reduce((s, p) => s + p[0], 0) / pts.length, cw = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  return pts.map(([u, w]) => { const l = Math.hypot(u - cu, w - cw) || 1; return [u - ((u - cu) / l) * b, w - ((w - cw) / l) * b]; });
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.95);
  fit(C, [W(-17, 85, D), W(17, 85, -D), W(0, 0, D), W(0, 0, -D), W(0, 110, 0), W(-14, 8, D), W(14, 8, -D)], 200, 166);
  const P = proj(C);
  const F = (u, w, d) => P(...W(u, w, d));
  const g = mk("g", {}, svg);
  const slab = (pts, d = D, b = 1.3) => {
    const s = mk("path", { class: "sil", d: poly(hull(pts.map(([u, w]) => F(u, w, -d)).concat(pts.map(([u, w]) => F(u, w, d))))) }, g);
    if (b) mk("path", { class: "nf lo", d: poly(shrink(pts, b).map(([u, w]) => F(u, w, d))) }, g);
    return s;
  };
  slab(fillet([[-8.5, 31], [8.5, 31], [5, 71], [-5, 71]], [1, 1, 1, 1]), 3);
  slab(fillet([[-4, 0], [4, 0], [9, 8], [-9, 8]], [1.5, 1.5, 1, 1]), 3, 0);
  slab(rect(-14, 7, 14, 32, 2));
  mk("path", { class: "nf lo", d: poly(rect(-10.5, 11, 10.5, 28, 1.5).map(([u, w]) => F(u, w, D))) }, g);
  slab(ring([0, 85], 17, 56));
  slab(rect(-1.2, 101.5, 1.2, 105.5, 0.5), 1.2, 0);
  slab(ring([0, 108], 3, 20), 3, 0);
  // the dial: a ring, twelve ticks and the two hands at ten past ten
  const pt = (r, t, c = [0, 85]) => F(c[0] + r * Math.sin(t), c[1] + r * Math.cos(t), D + 0.1);
  mk("path", { class: "nf", d: poly(ring([0, 85], 12.5).map(([u, w]) => F(u, w, D + 0.1))) }, g);
  let ticks = "";
  for (let k = 0; k < 12; k++) ticks += seg(pt(10.6, (k * Math.PI) / 6), pt(12.5, (k * Math.PI) / 6));
  mk("path", { class: "nf lo", d: ticks + seg(pt(0, 0), pt(6.5, rad(-60))) + seg(pt(0, 0), pt(9.5, rad(60))) }, g);
  // the pendulum, in front of the throat and box
  const rod = mk("path", { class: "nf hi" }, g), bob = mk("path", { class: "hi" }, g);
  const O = F(PIV[0], PIV[1], D), A = F(PIV[0] + 1, PIV[1], D), Bv = F(PIV[0], PIV[1] + 1, D);
  const ax = A[0] - O[0], ay = A[1] - O[1], bx = Bv[0] - O[0], by = Bv[1] - O[1], det = ax * by - ay * bx;

  const al = spring(REST);
  let last = NaN;
  function draw() {
    if (Math.abs(al.x - last) < 1e-5) return;
    last = al.x;
    const bu = PIV[0] + LEN * Math.sin(al.x), bw = PIV[1] - LEN * Math.cos(al.x);
    rod.setAttribute("d", seg(F(PIV[0], PIV[1], D + 0.3), F(bu, bw, D + 0.3)));
    bob.setAttribute("d", poly(ring([bu, bw], BOB, 24).map(([u, w]) => F(u, w, D + 0.3))));
  }
  const L = register(stage, (dt) => { const m = stepS(al, dt); draw(); return m; });
  bag.add(L.unregister);

  const rest = () => { al.t = REST; read.textContent = "rest"; L.wake(); };
  bag.add(pointer(stage, {
    move: (p) => {
      const x = p[0] - O[0], y = p[1] - O[1], u = (x * by - y * bx) / det, w = (ax * y - ay * x) / det;
      if (Math.abs(u) > 70 || w < -85 || w > 50) return rest();
      al.t = clamp(u / 14, -1, 1) * MAX * value;
      read.textContent = (al.t >= 0 ? "+" : "−") + Math.abs((al.t * 180) / Math.PI).toFixed(1) + "°";
      L.wake();
    },
    leave: rest,
  }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";
  draw();
  return { set: (v) => { value = v; }, destroy: bag.dispose };
}

hairline({
  name: "banjoclock",
  means: "A banjo clock: the pendulum in its throat swings toward the pointer's side, clamped inside the box window.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.2],
  tour: [[237, 254], [165, 250], [205, 150], null],
  mount,
});

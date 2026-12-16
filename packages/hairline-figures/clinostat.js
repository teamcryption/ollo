/**
 * Clinostat: a plant pot lying on its side on a motor's horizontal shaft,
 * a shoot curving out of the soil. The pointer is where the shoot should
 * point: the pot turns on its axis toward it, on a spring. At rest the shoot
 * leans up and away and the pot's rim is bright. The slider is the spring.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit
 * is the pointer's angle round the axis's fixed screen point.
 */
const {
  Cam, fit, facing, hull, open, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const AZ = 40, REST = 1.15;
const xr = (P, x, y, z, r, n = 28) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, y + r * Math.cos(t), z + r * Math.sin(t)); });

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-46, -16, 0], [40, 16, 0], [40, -16, 0], [-46, 16, 0], [38, -40, 80], [38, 40, 80], [38, 0, 84], [38, 0, 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-46, -16, 40, 16, 6, 1.5);
  put(solid(g), prism(P, front, br, bi, 0, 5));
  const [mr, mi] = rings(-42, -12, -22, 12, 5, 1.2);
  const motor = solid(g);
  put(motor, prism(P, front, mr, mi, 5, 52));
  mk("path", { class: "nf lo", d: poly(xr(P, -22, 0, AZ, 6)) }, motor.g);
  mk("path", { class: "sil", d: poly(hull(xr(P, -22, 0, AZ, 2.4).concat(xr(P, -1, 0, AZ, 2.4)))) }, g);
  mk("path", { class: "sil", d: poly(hull(xr(P, -2.5, 0, AZ, 11).concat(xr(P, 0, 0, AZ, 11)))) }, g);
  mk("path", { class: "sil", d: poly(hull(xr(P, 0, 0, AZ, 9).concat(xr(P, 22, 0, AZ, 13.5)))) }, g);
  const rim = mk("path", { class: "nf", d: poly(xr(P, 22, 0, AZ, 13.5)) }, g);
  mk("path", { class: "nf lo", d: poly(xr(P, 20.5, 0, AZ, 11.6)) }, g);
  const shoot = mk("g", {}, g);
  const stem = mk("path", { class: "nf sil" }, shoot);
  const leaves = [0, 1, 2].map(() => mk("path", { class: "sil" }, shoot));
  const ph = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;

  function leaf(T, e, L, W) {
    const q = (a, b) => P(T[0] + b * W, T[1] + e[1] * a * L, T[2] + e[2] * a * L);
    return poly([q(0, 0), q(0.3, 0.7), q(0.7, 0.8), q(1, 0), q(0.7, -0.8), q(0.3, -0.7)]);
  }
  function draw() {
    if (ph.x === last) return;
    last = ph.x;
    const cy = Math.cos(ph.x), cz = Math.sin(ph.x);
    const pt = (t) => [20.5 + 17 * t, 30 * t * t * cy, AZ + 30 * t * t * cz];
    const pts = [];
    for (let i = 0; i <= 12; i++) pts.push(P(...pt(i / 12)));
    stem.setAttribute("d", open(pts));
    const T = pt(1), M = pt(0.55), r45 = (s) => [0, cy * 0.7 - s * cz * 0.7, cz * 0.7 + s * cy * 0.7];
    leaves[0].setAttribute("d", leaf(T, r45(1), 13, 4));
    leaves[1].setAttribute("d", leaf(T, r45(-1), 13, 4));
    leaves[2].setAttribute("d", leaf(M, [0, -cz, cy], 9, 3));
  }
  const B = register(stage, (dt) => { const m = stepS(ph, dt); draw(); return m; });
  bag.add(B.unregister);

  const O = P(28, 0, AZ), o = P(0, 0, 0), a = P(0, 1, 0), b = P(0, 0, 1);
  const A = [a[0] - o[0], a[1] - o[1]], Bv = [b[0] - o[0], b[1] - o[1]], det = A[0] * Bv[1] - A[1] * Bv[0];
  const near = (f) => { while (f - ph.t > Math.PI) f -= 2 * Math.PI; while (f - ph.t < -Math.PI) f += 2 * Math.PI; return f; };
  function aim(p) {
    const d0 = p[0] - O[0], d1 = p[1] - O[1], r = Math.hypot(d0, d1);
    if (r > 150) return null;
    if (r < 6) return ph.t;
    return near(Math.atan2((A[0] * d1 - A[1] * d0) / det, (d0 * Bv[1] - d1 * Bv[0]) / det));
  }
  function set(f) {
    over = f !== null;
    ph.t = over ? f : near(REST);
    rim.classList.toggle("hi", !over);
    stem.classList.toggle("hi", over);
    leaves.forEach((l) => l.classList.toggle("hi", over));
    const turn = ((ph.t / (2 * Math.PI)) % 1 + 1) % 1;
    read.textContent = over ? (turn * 2).toFixed(1) + " rpm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => set(aim(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return {
    set: (v) => { ph.k = 100 * v; ph.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "clinostat",
  means: "A clinostat: the pot on the motor's shaft turns on its axis so the shoot points toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[301, 91], [229, 280], [131, 174], null],
  mount,
});

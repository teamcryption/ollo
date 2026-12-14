/**
 * Auxanometer: a potted shoot on a long base, its tip tied by a thread over
 * a pulley whose arm sweeps a quarter-round scale plate. The pointer is
 * where the arm should point: it swings up the arc toward it, on a spring.
 * At rest the arm lies low and the pulley is bright. The slider is the spring.
 *
 * The pattern: a continuous aim on one angle; the hit is the pointer's angle
 * round the pivot's fixed screen point, clamped to the arc.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Q = [6, 22], R = 34, A0 = 0.1, A1 = 1.5, REST = 0.42, PX = -24;
const deg = Math.PI / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-40, -14, 0], [50, 14, 0], [50, -14, 0], [-40, 14, 0], [-24, 0, 66], [Q[0] + R + 4, 0, Q[1] + R + 4], [Q[0], 0, Q[1] + R + 6]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const xz = (pts, y) => pts.map(([x, z]) => P(x, y, z));
  const [br, bi] = rings(-40, -14, 50, 14, 6, 1.5);
  put(solid(g), prism(P, front, br, bi, 0, 5));
  // the pot and its shoot, far end of the base
  const ring = (cx, cy, z, r) => Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return P(cx + r * Math.cos(t), cy + r * Math.sin(t), z); });
  mk("path", { class: "sil", d: poly(hull(ring(PX, 0, 5, 6.5).concat(ring(PX, 0, 20, 9)))) }, g);
  mk("path", { class: "nf lo", d: poly(ring(PX, 0, 20, 9)) }, g);
  const stemPts = [[PX, 0, 19], [PX + 1, 0, 32], [PX - 1, 0, 46], [PX, 0, 60]];
  mk("path", { class: "nf sil", d: open(stemPts.map((p) => P(...p))) }, g);
  const leaf = (b, s) => poly([[0, 0], [5 * s, 3], [11 * s, 3.5], [14 * s, 0], [9 * s, -2], [4 * s, -2]].map(([u, v]) => P(b[0] + u, 0, b[2] + v + Math.abs(u) * 0.35)));
  mk("path", { class: "sil", d: leaf([PX + 0.5, 0, 34], -1) + leaf([PX - 0.5, 0, 44], 1) + leaf([PX - 0.2, 0, 53], -1) }, g);
  // the scale plate: a quarter round standing on a foot, ticks on its face
  const arc = [];
  for (let a = -2; a <= 96; a += 6) arc.push([Q[0] + (R + 3) * Math.cos(a * deg), Q[1] + (R + 3) * Math.sin(a * deg)]);
  const outline = [[Q[0] - 5, 5], [Q[0] + R + 3, 5]].concat(arc);
  mk("path", { class: "sil", d: poly(hull(xz(outline, -1.5).concat(xz(outline, 1.5)))) }, g);
  const ticks = [];
  for (let a = 0; a <= 90; a += 10) ticks.push(seg(P(Q[0] + (R - (a % 30 ? 3 : 6)) * Math.cos(a * deg), 1.5, Q[1] + (R - (a % 30 ? 3 : 6)) * Math.sin(a * deg)), P(Q[0] + R * Math.cos(a * deg), 1.5, Q[1] + R * Math.sin(a * deg))));
  mk("path", { class: "nf lo", d: ticks.join("") + open(arc.map(([x, z]) => P(x, 1.5, z)).slice(1, -1)) }, g);
  // the thread from the shoot's tip over the pulley
  mk("path", { class: "nf lo", d: seg(P(PX, 0, 60), P(Q[0], 3, Q[1] + 6)) }, g);
  const disc = (y, r) => Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return P(Q[0] + r * Math.cos(t), y, Q[1] + r * Math.sin(t)); });
  const pulley = mk("path", { class: "sil", d: poly(hull(disc(1.5, 6).concat(disc(3.5, 6)))) }, g);
  const arm = mk("path", { class: "sil" }, g), hub = mk("path", { class: "nf lo", d: poly(disc(5.5, 2)) }, g);
  const an = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    if (an.x === last) return;
    last = an.x;
    const c = Math.cos(an.x), s = Math.sin(an.x);
    const shape = [[-9, -3.5], [-9, 3.5], [-4, 3.5], [R + 2, 1.2], [R + 5, 0], [R + 2, -1.2], [-4, -3.5]];
    const at = ([u, v]) => [Q[0] + u * c - v * s, Q[1] + u * s + v * c];
    const pts = shape.map(at);
    arm.setAttribute("d", poly(hull(xz(pts, 3.5).concat(xz(pts, 5.5)))));
  }
  const B = register(stage, (dt) => { const m = stepS(an, dt); draw(); return m; });
  bag.add(B.unregister);
  hub.after(arm);

  const O = P(Q[0], 4, Q[1]), o = P(0, 0, 0), a = P(1, 0, 0), b = P(0, 0, 1);
  const Av = [a[0] - o[0], a[1] - o[1]], Bv = [b[0] - o[0], b[1] - o[1]], det = Av[0] * Bv[1] - Av[1] * Bv[0];
  function aim(p) {
    const d0 = p[0] - O[0], d1 = p[1] - O[1], r = Math.hypot(d0, d1);
    if (r > 160) return null;
    const f = Math.atan2((Av[0] * d1 - Av[1] * d0) / det, (d0 * Bv[1] - d1 * Bv[0]) / det);
    return clamp(f < -Math.PI / 2 ? A1 : f, A0, A1);
  }
  function set(f) {
    const over = f !== null;
    an.t = over ? f : REST;
    pulley.classList.toggle("hi", !over);
    arm.classList.toggle("hi", over);
    read.textContent = over ? Math.round(((f - A0) / (A1 - A0)) * 40) + " mm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => set(aim(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return {
    set: (v) => { an.k = 100 * v; an.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "auxanometer",
  means: "An arc auxanometer: the indicator arm on the shoot's pulley swings up the scale arc toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[217, 120], [262, 168], [196, 104], null],
  mount,
});

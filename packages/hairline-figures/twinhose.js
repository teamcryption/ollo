/**
 * Twin hose regulator: a round regulator can with its diaphragm cover and
 * a centre boss, two corrugated hoses looping out of its sides and meeting
 * at a mouthpiece with its bite flange. The pointer's height sets the depth:
 * lower is deeper, the diaphragm is pressed down and the hoses draw in, on a
 * spring. At rest it sits at the surface, the boss bright. The slider is how
 * far the pressure squeezes.
 *
 * The pattern: one continuous value on a spring; the hit is the pointer's
 * screen height over the figure, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 18, CZ = 12, HR = 4.4, V = [0.612, 0.612, 0.5], O = [-Math.SQRT1_2, Math.SQRT1_2, 0], M = [30, 30, 7];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
function ring3(c, d, r, n = 18) {
  let u = [d[1], -d[0], 0], un = Math.hypot(u[0], u[1]);
  if (un < 1e-6) { u = [1, 0, 0]; un = 1; }
  u = u.map((x) => x / un);
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])); });
}
function hosePath(side) {
  const o = O.map((x) => x * side), p0 = add([0, 0, 6], o, R + 1), p1 = add(add(p0, o, 24), [0, 0, 20]), p3 = add(M, o, 7), p2 = add(add(p3, o, 26), [0, 0, 16]);
  const out = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26, s = 1 - t, b = (j) => s * s * s * p0[j] + 3 * s * s * t * p1[j] + 3 * s * t * t * p2[j] + t * t * t * p3[j];
    const d = (j) => 3 * s * s * (p1[j] - p0[j]) + 6 * s * t * (p2[j] - p1[j]) + 3 * t * t * (p3[j] - p2[j]);
    out.push({ c: [b(0), b(1), b(2)], d: nrm([d(0), d(1), d(2)]) });
  }
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let squeeze = value;
  const C = Cam(45, 0.5, 3.3);
  fit(C, [[-R, -R, 0], [R, R, 0], [-R, R, 0], [R, -R, 0], add([0, 0, 30], O, R + 28), add([0, 0, 30], O, -R - 28), [M[0] + 6, M[1] + 6, 0], [0, 0, CZ + 6]], 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the can, its clamp band and the diaphragm cover, then the boss that presses
  const [cr, ci] = rings(-R, -R, R, R, R, 1.6);
  put(solid(g), prism(P, front, cr, ci, 0, CZ));
  const [kr, ki] = rings(-R + 4, -R + 4, R - 4, R - 4, R - 4, 1.2);
  put(solid(g), prism(P, front, kr, ki, CZ, CZ + 1.2));
  const boss = solid(g);
  boss.sil.classList.add("hi");
  // the hoses: corrugation rings along both loops, painted far to near
  const discs = hosePath(1).concat(hosePath(-1)).map((q) => ({ ...q, z: q.c[0] * V[0] + q.c[1] * V[1] + q.c[2] * V[2] }));
  discs.sort((a, b) => a.z - b.z);
  discs.forEach((q) => { q.el = mk("path", { class: "sil" }, g); });
  // the mouthpiece across the hose ends, and its bite flange facing us
  const mp = ring3(add(M, O, -7), O, 4).concat(ring3(add(M, O, 7), O, 4)).map((p) => P(...p));
  mk("path", { class: "sil", d: poly(hull(mp)) }, g);
  const fl = ring3(add(M, [3, 3, 0]), nrm([1, 1, 0]), 6, 24).map((p) => [p[0], p[1], M[2] + (p[2] - M[2]) * 0.7]);
  mk("path", { class: "sil", d: poly(hull(fl.map((p) => P(...p)).concat(fl.map((p) => P(p[0] - 1.5, p[1] - 1.5, p[2]))))) }, g);

  const dep = spring(0);
  let last = NaN, over = false;
  function draw() {
    const v = Math.round(dep.x * 1000) / 1000;
    if (v === last) return;
    last = v;
    const h = 5 - 3.6 * v * squeeze, [br, bi] = rings(-6, -6, 6, 6, 6, 1);
    put(boss, prism(P, front, br, bi, CZ + 1.2 - 1.5, CZ + 1.2 + h));
    const r = HR * (1 - 0.28 * v * squeeze);
    discs.forEach((q) => q.el.setAttribute("d", poly(ring3(q.c, q.d, r).map((p) => P(...p)))));
    read.textContent = over ? (1 + 4 * v).toFixed(1) + " bar" : "rest";
  }
  const B = register(stage, (dt) => { const m = stepS(dep, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    over = !!p && p[0] > 30 && p[0] < 370 && p[1] > 20 && p[1] < 300;
    dep.t = over ? clamp((p[1] - 60) / 200, 0, 1) : 0;
    last = NaN;
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  draw();
  return { set: (v) => { squeeze = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "twinhose",
  means: "A twin hose regulator: lower pointer means deeper, so the diaphragm presses down and both corrugated hoses draw in.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.2],
  tour: [[200, 110], [214, 190], [200, 250], null],
  mount,
});

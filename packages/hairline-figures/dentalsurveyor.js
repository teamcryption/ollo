/**
 * Dental surveyor: a base platform, an upright post, a horizontal arm with
 * the analysing rod hanging in its chuck, and below it the model table on a
 * ball joint carrying a horseshoe cast. The pointer is the path of insertion:
 * the table tilts toward it on two springs, further the further it is. At
 * rest the table leans a little to the left, bright.
 *
 * The pattern: a continuous tilt (two springs on a tilt vector); the hit is
 * the ground plane.
 */
const {
  Cam, circ, fit, hull, poly, prism, proj, rings, unproj, clamp, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid, facing,
} = HL;

const TC = [12, 0, 27], TR = 18, MAX = 24, REST = [-4, 9];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
const at = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-44, -32, 0], [42, 32, 0], [-44, 32, 0], [42, -32, 0], [-30, 0, 84], [16, 0, 84], [12, 24, 30]], 200, 166);
  const P = proj(C), front = facing(C);
  const disc = (c, d, r, n = 28) => {
    d = nrm(d); const u = nrm(cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), v = cross(d, u);
    return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
  };
  const tube = (a, b, r, rb = r) => poly(hull(disc(a, sub(b, a), r).concat(disc(b, sub(b, a), rb))));
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-44, -32, 42, 32, 10, 2.2);
  put(solid(g), prism(P, front, br, bi, 0, 6));
  put(solid(g), prism(P, front, at(-30, 0, 7), at(-30, 0, 5.8), 6, 9));
  put(solid(g), prism(P, front, at(-30, 0, 4.2), null, 9, 84));
  const [ar, ai] = rings(-35, -3.5, 17, 3.5, 3, 1);
  put(solid(g), prism(P, front, ar, ai, 77, 83));
  put(solid(g), prism(P, front, at(TC[0], TC[1], 5.5), at(TC[0], TC[1], 4.4), 6, 9));
  put(solid(g), prism(P, front, at(TC[0], TC[1], 2.6), null, 9, TC[2] - 4));
  mk("path", { class: "sil", d: poly(disc([TC[0], TC[1], TC[2] - 3], [1, 1, 0.8], 4.6)) }, g);
  const table = mk("path", { class: "sil hi" }, g), top = mk("path", { class: "lo nf" }, g), cast = mk("path", {}, g);
  mk("path", { class: "sil", d: tube([12, 0, 77], [12, 0, 70], 3.4) }, g);
  mk("path", { class: "sil", d: tube([12, 0, 70], [12, 0, 44], 1.3, 0.6) }, g);

  const sx = spring(REST[0], { k: 100 * value, c: 18 * Math.sqrt(value) }), sy = spring(REST[1], { k: 100 * value, c: 18 * Math.sqrt(value) });
  let key = "";
  function draw() {
    const k = sx.x.toFixed(2) + "," + sy.x.toFixed(2);
    if (k === key) return;
    key = k;
    const t = rad(Math.hypot(sx.x, sy.x)), ax = nrm([-sy.x, sx.x, 0]);
    // Rodrigues: rotate a local point about ax by t, then put it at the table centre
    const R = (p) => {
      const c = Math.cos(t), s = Math.sin(t), kx = cross(ax, p), d = ax[0] * p[0] + ax[1] * p[1];
      return [0, 1, 2].map((j) => TC[j] + p[j] * c + kx[j] * s + ax[j] * d * (1 - c));
    };
    const ring = (r, z, n = 40) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(...R([r * Math.cos(a), r * Math.sin(a), z])); });
    table.setAttribute("d", poly(hull(ring(TR, 0).concat(ring(TR, 3)))));
    top.setAttribute("d", poly(ring(TR - 1.6, 3)));
    // the horseshoe cast: an arch open toward -x, its two arcs joined at the heels
    const arch = [];
    for (let i = 0; i <= 14; i++) { const a = rad(-120 + (240 * i) / 14); arch.push(P(...R([2 + 12 * Math.cos(a), 12 * Math.sin(a), 6]))); }
    for (let i = 14; i >= 0; i--) { const a = rad(-120 + (240 * i) / 14); arch.push(P(...R([2 + 6.5 * Math.cos(a), 6.5 * Math.sin(a), 6]))); }
    const base = [];
    for (let i = 0; i <= 14; i++) { const a = rad(-120 + (240 * i) / 14); base.push(P(...R([2 + 12 * Math.cos(a), 12 * Math.sin(a), 3]))); }
    cast.setAttribute("d", poly(hull(arch.slice(0, 15).concat(base))) + poly(arch));
  }
  const B = register(stage, (dt) => { const a = stepS(sx, dt), b = stepS(sy, dt); draw(); return a || b; });
  bag.add(B.unregister);
  function tilt(v) {
    const [a, b] = v ?? REST;
    sx.t = a; sy.t = b;
    read.textContent = v ? `${Math.round(Math.hypot(a, b))}°` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), dx = x - TC[0], dy = y - TC[1], d = Math.hypot(dx, dy);
      if (d > 140) return tilt(null);
      const m = MAX * clamp((d - 4) / 70, 0, 1) / (d || 1);
      tilt([dx * m, dy * m]);
    },
    leave: () => tilt(null),
  }));
  bag.add(() => svg.replaceChildren());
  tilt(null);
  draw();
  return {
    set: (v) => { sx.k = sy.k = 100 * v; sx.c = sy.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "dentalsurveyor",
  means: "A dental surveyor: the model table with its horseshoe cast tilts on its ball joint toward the pointer, under the rod.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[233, 266], [182, 170], [218, 289], null],
  mount,
});

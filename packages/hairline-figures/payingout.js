/**
 * Paying-out machine: a cable ship's big grooved sheave on two pedestals,
 * the cable running over it, a brake shoe under its rim and a tall brake
 * lever beside it. The pointer, read left to right, is how hard the lever is
 * pulled: it swings back on a spring and the shoe closes onto the rim, so
 * the sheave slows. At rest the lever stands just off true and the cable is
 * bright. The slider is how stiffly the lever follows.
 *
 * The pattern: one continuous value on a spring (spotlights); the hit reads
 * the pointer's screen x, which never moves with the drawing.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rad, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const AZ = 44, R = 30, LV = 56, PV = [15, 30, 6], REST = 0.12;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
function ring3(P, c, d, r, n = 24) {
  d = nrm(d);
  const u = nrm(Math.abs(d[2]) < 0.9 ? cross(d, [0, 0, 1]) : cross(d, [1, 0, 0])), v = cross(u, d);
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, a = Math.cos(t) * r, b = Math.sin(t) * r;
    return P(c[0] + a * u[0] + b * v[0], c[1] + a * u[1] + b * v[1], c[2] + a * u[2] + b * v[2]);
  });
}
const tube = (P, a, b, r, n = 16) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; return poly(hull(ring3(P, a, d, r, n).concat(ring3(P, b, d, r, n)))); };
// a point on the sheave's face plane x, at angle t (0 = toward +y) and radius r
const onWheel = (P, x, t, r) => P(x, Math.cos(t) * r, AZ + Math.sin(t) * r);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-18, -62, 0], [24, 62, 0], [24, -62, 0], [-18, 62, 0], [0, 0, AZ + R + 3], [PV[0], PV[1] + LV * Math.sin(rad(30)), LV + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-18, -46, 24, 46, 6, 2);
  put(solid(g), prism(P, front, br, bi, 0, 5));
  const pedestal = (x0, x1) => {
    const s = solid(g), [r0, i0] = rings(x0, -12, x1, 12, 3, 1.2);
    put(s, prism(P, front, r0, i0, 5, AZ - 6));
    mk("path", { d: tube(P, [x0 - 1, 0, AZ], [x1 + 1, 0, AZ], 6, 24), class: "sil" }, g);
  };
  pedestal(-13, -7);
  // the sheave: a broad rim, its groove, spokes and hub on the near face
  const wheel = mk("path", { d: tube(P, [-4.5, 0, AZ], [4.5, 0, AZ], R, 64), class: "sil" }, g);
  mk("path", { d: poly(ring3(P, [4.5, 0, AZ], [1, 0, 0], R - 4, 56)), class: "nf lo" }, g);
  for (let k = 0; k < 6; k++) { const t = (k / 6) * Math.PI * 2 + 0.3; mk("path", { d: seg(onWheel(P, 4.5, t, 6), onWheel(P, 4.5, t, R - 4)), class: "nf lo" }, g); }
  mk("path", { d: poly(ring3(P, [4.5, 0, AZ], [1, 0, 0], 6, 20)), class: "nf" }, g);
  // the cable: in from the far side, over the top in the groove, and off to sea
  const arc = [];
  for (let i = 0; i <= 16; i++) arc.push(onWheel(P, 0, rad(160 - (i / 16) * 125), R + 0.6));
  const cable = mk("path", { d: open([P(0, -62, 8)].concat(arc, [P(0, 62, 20)])), class: "nf" }, g);
  const shoe = mk("path", { class: "sil" }, g), link = mk("path", { class: "nf" }, g);
  pedestal(7, 13);
  const lever = mk("path", { class: "sil" }, g), knob = mk("path", { class: "sil" }, g);
  mk("path", { d: tube(P, [PV[0] - 3, PV[1], PV[2]], [PV[0] + 3, PV[1], PV[2]], 3, 16), class: "sil" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;
  function draw() {
    const f = Math.round(sp.x * 1000) / 1000;
    if (f === last) return;
    last = f;
    const b = rad(lerp(-6, 30, f)), top = [PV[0], PV[1] + LV * Math.sin(b), PV[2] + LV * Math.cos(b)];
    lever.setAttribute("d", tube(P, PV, top, 1.8, 14));
    knob.setAttribute("d", tube(P, top, [top[0], top[1] + 4 * Math.sin(b), top[2] + 4 * Math.cos(b)], 3, 16));
    // the shoe: a curved block under the rim's near-low quarter, closing in
    const gap = lerp(7, 0.8, f), pts = [];
    for (const x of [-4, 4]) for (let i = 0; i <= 6; i++) { const t = rad(-62 + i * 7); pts.push(onWheel(P, x, t, R + gap), onWheel(P, x, t, R + gap + 3.5)); }
    shoe.setAttribute("d", poly(hull(pts)));
    const mid = [PV[0], PV[1] + 22 * Math.sin(b), PV[2] + 22 * Math.cos(b)];
    link.setAttribute("d", seg(onWheel(P, 4, rad(-41), R + gap + 3.5), P(...mid)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const L = P(0, 50, 0)[0], Rx = P(20, -40, 0)[0];
  function retarget() {
    sp.t = over == null ? REST : over;
    lever.classList.toggle("hi", over != null);
    knob.classList.toggle("hi", over != null);
    cable.classList.toggle("hi", over == null);
    read.textContent = over == null ? "rest" : Math.round(lerp(120, 6, over)) + "rpm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { over = p[0] < L - 30 || p[0] > Rx + 30 ? null : clamp((p[0] - L) / (Rx - L), 0, 1); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "payingout",
  means: "A cable ship's paying-out machine: pull the brake lever with the pointer and the shoe closes on the sheave to slow it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[140, 200], [200, 200], [260, 200], null],
  mount,
});

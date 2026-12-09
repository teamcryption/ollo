/**
 * Barograph: a clockwork drum wrapped in its chart, a stack of aneroid
 * capsules beside it, and a long pen arm from a pivot post that rests its nib
 * on the drum. The pointer's place across the base is the pressure: the drum
 * turns on a spring, its chart lines and ink trace sweeping round, and the pen
 * arm rises with the capsules. At rest the pen arm is bright, mid-chart. The
 * slider is how far the drum turns over the full sweep.
 *
 * The pattern: a continuous input (spring) read from a fixed screen band.
 */
const {
  Cam, circ, clamp, fit, facing, lerp, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const DXc = -16, DYc = -2, DR = 22, Z0 = 10, Z1 = 54, PIV = [36, 16, 36], NIB = 0.75, REST = 0.4;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let sweep = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-48, -28, 0], [48, 28, 0], [48, -28, 0], [-48, 28, 0], [DXc, DYc, Z1 + 3], [PIV[0], PIV[1], PIV[2] + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-48, -28, 48, 28, 6, 2);
  put(solid(g), prism(P, front, br, bi, 0, Z0));
  // the drum, its cap, and the chart drawn on it
  put(solid(g), prism(P, front, disc(DXc, DYc, DR, 48), disc(DXc, DYc, DR - 2, 48), Z0, Z1));
  put(solid(g), prism(P, front, disc(DXc, DYc, 3, 16), disc(DXc, DYc, 2, 16), Z1, Z1 + 3));
  const chart = mk("path", { class: "nf lo" }, g);
  const trace = mk("path", { class: "nf sil" }, g);
  // the aneroid capsules
  for (let k = 0; k < 4; k++) {
    const z = Z0 + 1 + k * 4;
    put(solid(g), prism(P, front, disc(24, -8, 11, 32), disc(24, -8, 9.5, 32), z, z + 2.6));
  }
  const link = mk("path", { class: "nf sil" }, g);
  put(solid(g), prism(P, front, disc(PIV[0], PIV[1], 2.6, 16), disc(PIV[0], PIV[1], 1.6, 16), Z0, PIV[2]));
  const arm = mk("path", { class: "nf hi" }, g);

  const s = spring(REST);
  let last = NaN, v0 = -1;
  const pt = (a, r, z) => P(DXc + r * Math.cos(a), DYc + r * Math.sin(a), z);
  const vis = (a) => front({ u: 0, v: 0, nu: Math.cos(a), nv: Math.sin(a) });
  function draw() {
    if (s.x === last) return;
    last = s.x;
    const th = s.x * Math.PI * sweep;
    let d = "";
    for (let k = 0; k < 18; k++) {
      const a = th + (k * Math.PI) / 9;
      if (vis(a) && vis(a + 0.15) && vis(a - 0.15)) d += seg(pt(a, DR, Z0 + 5), pt(a, DR, Z1 - 5));
    }
    for (const z of [Z0 + 12, Z1 - 12]) {
      const pts = [];
      for (let i = 0; i <= 40; i++) { const a = -Math.PI / 2 + (i / 40) * Math.PI * 2; if (vis(a)) pts.push(pt(a, DR, z)); }
      d += open(pts);
    }
    chart.setAttribute("d", d);
    const tr = [];
    for (let i = 0; i <= 60; i++) {
      const a = -Math.PI / 2 + (i / 60) * Math.PI * 2;
      if (vis(a)) tr.push(pt(a, DR, (Z0 + Z1) / 2 + 7 * Math.sin(3 * (a - th)) + 3 * Math.sin(7 * (a - th))));
    }
    trace.setAttribute("d", open(tr));
    const nz = lerp(Z0 + 8, Z1 - 8, s.x), nib = [DXc + DR * Math.cos(NIB), DYc + DR * Math.sin(NIB), nz];
    const pv = P(...PIV), nb = P(...nib);
    arm.setAttribute("d", seg(pv, nb) + seg(nb, P(nib[0] - 2, nib[1], nz - 3)));
    const m = [lerp(PIV[0], nib[0], 0.3), lerp(PIV[1], nib[1], 0.3), lerp(PIV[2], nz, 0.3)];
    link.setAttribute("d", seg(P(24, -8, Z0 + 15.6), P(...m)));
  }
  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);

  const L = P(-48, 28, 0)[0], Rr = P(48, -28, 0)[0], T = P(DXc, DYc, Z1 + 3)[1], Bt = P(48, 28, 0)[1];
  function set(v) {
    v0 = v;
    s.t = v < 0 ? REST : v;
    read.textContent = v < 0 ? "rest" : Math.round(lerp(960, 1050, v)) + " hPa";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, {
    move: ([x, y]) => set(x < L - 10 || x > Rr + 10 || y < T - 10 || y > Bt + 10 ? -1 : clamp((x - L) / (Rr - L), 0, 1)),
    leave: () => set(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sweep = v; last = NaN; draw(); }, destroy: bag.dispose };
}

hairline({
  name: "barograph",
  means: "A barograph: move across it and the clockwork drum turns its chart while the pen arm rises with the pressure.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 2],
  tour: [[110, 185], [200, 206], [300, 210], null],
  mount,
});

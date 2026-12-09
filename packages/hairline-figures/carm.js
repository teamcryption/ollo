/**
 * C-arm: a mobile X-ray C-arm, a cart and column holding a carriage that the
 * C arc rides through, a detector disc at one end and the tube at the other.
 * The pointer pulls the arc round its hub: the C orbits on a spring until
 * its opening faces the pointer, and lights. At rest it sits a little turned
 * with the detector bright. The slider is how far the arc may orbit.
 *
 * The pattern: one continuous angle (a spring), read from the pointer's
 * place in the arc's own plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, lerp, poly, prism, proj, rad, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CZ = 60, RO = 46, RI = 36, RM = 41, RC = 5, GAP = 55, T = 3, REST = 14;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.0);
  const circle = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; circle.push([(RO + 6) * Math.cos(a), 0, CZ + (RO + 6) * Math.sin(a)]); }
  fit(C, circle.concat([[-86, -24, 0], [-86, 24, 0], [-36, 24, 0], [-36, -24, 0]]), 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };

  box(-86, -24, -36, 24, 8, 1.6, 0, 10);
  box(-70, -7, -56, 7, 4, 1.2, 10, 66);
  box(-60, -9, -30, -3, 2.5, 0.8, 52, 68);
  const back = mk("path", { class: "lo" }, g), dBack = mk("path", { class: "lo" }, g), tBack = mk("path", { class: "lo" }, g);
  const arc = mk("path", { class: "sil" }, g), det = mk("path", { class: "sil" }, g), tube = mk("path", { class: "sil" }, g);
  box(-50, 3, -32, 8, 2.5, 0.8, 52, 68);

  const phi = spring(REST);
  let last = NaN, over = false;
  const at = (y) => (q) => P(q[0], y, CZ + q[1]);

  function outline(f) {
    const pts = [], a0 = rad(f + GAP), a1 = rad(f + 360 - GAP), n = 48;
    const er = (a) => [Math.cos(a), Math.sin(a)], et = (a) => [-Math.sin(a), Math.cos(a)];
    for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); pts.push([RO * Math.cos(a), RO * Math.sin(a)]); }
    for (let i = 1; i < 8; i++) { const t = (i / 8) * Math.PI, r = er(a1), e = et(a1); pts.push([RM * r[0] + RC * (r[0] * Math.cos(t) + e[0] * Math.sin(t)), RM * r[1] + RC * (r[1] * Math.cos(t) + e[1] * Math.sin(t))]); }
    for (let i = n; i >= 0; i--) { const a = lerp(a0, a1, i / n); pts.push([RI * Math.cos(a), RI * Math.sin(a)]); }
    for (let i = 9; i < 16; i++) { const t = (i / 8) * Math.PI, r = er(a0), e = et(a0); pts.push([RM * r[0] + RC * (r[0] * Math.cos(t) + e[0] * Math.sin(t)), RM * r[1] + RC * (r[1] * Math.cos(t) + e[1] * Math.sin(t))]); }
    return pts;
  }
  const disc = (a, r) => Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return [RM * Math.cos(a) + r * Math.cos(t), RM * Math.sin(a) + r * Math.sin(t)]; });

  function draw() {
    if (phi.x === last) return;
    last = phi.x;
    const o = outline(phi.x), dd = disc(rad(phi.x + GAP), 11), td = disc(rad(phi.x - GAP), 7);
    back.setAttribute("d", poly(o.map(at(-T))));
    arc.setAttribute("d", poly(o.map(at(T))));
    dBack.setAttribute("d", poly(dd.map(at(-T - 2))));
    det.setAttribute("d", poly(dd.map(at(T + 2))));
    tBack.setAttribute("d", poly(td.map(at(-T - 1))));
    tube.setAttribute("d", poly(td.map(at(T + 1))));
  }

  const B = register(stage, (dt) => { const m = stepS(phi, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: the pointer laid into the arc's plane (y = 0), which never moves
  const o0 = P(0, 0, CZ), ex = P(1, 0, CZ), ez = P(0, 0, CZ + 1);
  const ax = [ex[0] - o0[0], ex[1] - o0[1]], az = [ez[0] - o0[0], ez[1] - o0[1]], det2 = ax[0] * az[1] - ax[1] * az[0];
  function set(ang) {
    over = ang !== null;
    phi.t = over ? ang : REST;
    arc.classList.toggle("hi", over);
    det.classList.toggle("hi", !over);
    read.textContent = over ? Math.round(ang) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const dx = p[0] - o0[0], dy = p[1] - o0[1];
      const a = (dx * az[1] - dy * az[0]) / det2, b = (ax[0] * dy - ax[1] * dx) / det2;
      if (Math.hypot(a, b) > RO + 40) return set(null);
      set(clamp((Math.atan2(b, a) * 180) / Math.PI, -reach, reach));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  draw();
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "carm",
  means: "A mobile X-ray C-arm: the C arc orbits round its hub until its opening faces the pointer.",
  rules: [1, 3, 5, 8],
  range: [30, 80, 110],
  tour: [[306, 199], [241, 86], [190, 250], null],
  mount,
});

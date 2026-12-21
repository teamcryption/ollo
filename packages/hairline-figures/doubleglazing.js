/**
 * Double glazing: a window frame standing on its sill, two glass panes inside
 * it, each with a glint. The pointer across the window sets the cavity: the
 * panes slide together toward the left of the frame and apart toward the
 * right. At rest they stand a wide cavity apart, the near pane bright. The
 * slider is the widest cavity.
 *
 * The pattern: one continuous value, on a spring; the hit reads the pointer's
 * x against the frame, which never moves.
 */
const { Cam, clamp, facing, fit, open, poly, prism, proj, rings, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const W = 64, H = 76, D = 24, F = 6, REST = 14, I = F + 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wide = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-6, -8, -3], [W + 6, D + 8, -3], [W + 6, -8, -3], [-6, D + 8, -3], [-2, 0, H + 2 * F], [W + 2, D, H + 2 * F]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (el, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.6) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); };

  box(solid(g), -6, -8, W + 6, D + 8, -3, 0, 4, 1.6);
  box(solid(g), -2, -2, W + 2, D + 2, 0, F, 1.5, 0.8);
  box(solid(g), 0, 0, F, D, F, F + H, 1.5, 0.8);
  const panes = [0, 1].map(() => { const pg = mk("g", {}, g); return { sil: mk("path", { class: "nf sil" }, pg), cr: mk("path", { class: "nf lo" }, pg) }; });
  box(solid(g), 0, 0, W, D, F + H, 2 * F + H, 1.5, 0.8);
  box(solid(g), W - F, 0, W, D, F, F + H, 1.5, 0.8);
  // the spacer bar: a dashed guide along the sill between the panes
  const spacer = mk("path", { class: "dash nf" }, g);
  g.insertBefore(spacer, panes[0].sil.parentNode);

  const gap = spring(REST);
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    const ys = [D / 2 - v / 2, D / 2 + v / 2];
    panes.forEach((p, k) => {
      const y = ys[k], Q = (x, z) => P(x, y, z), Q2 = (x, z) => P(x, y + 1.2, z);
      p.sil.setAttribute("d", poly([Q(I, I), Q(W - I, I), Q(W - I, F + H - 3), Q(I, F + H - 3)]));
      p.cr.setAttribute("d", open([Q2(I, I), Q2(W - I, I), Q2(W - I, F + H - 3)]) + open([Q(F + 8, F + 30), Q(F + 30, F + 66)]) + open([Q(F + 16, F + 26), Q(F + 28, F + 46)]));
    });
    spacer.setAttribute("d", open([P(F, ys[0], F + 0.3), P(F, ys[1], F + 0.3)]) + open([P(W - F, ys[0], F + 0.3), P(W - F, ys[1], F + 0.3)]));
  }
  draw(REST);
  panes[1].sil.classList.add("hi");

  const B = register(stage, (dt) => { const m = stepS(gap, dt); draw(gap.x); return m; });
  bag.add(B.unregister);

  const L = P(0, D / 2, F + H / 2), R = P(W, D / 2, F + H / 2);
  function hit([sx, sy]) {
    if (sx < L[0] - 10 || sx > R[0] + 10 || Math.abs(sy - (L[1] + R[1]) / 2) > 110) return null;
    return clamp((sx - L[0]) / (R[0] - L[0]), 0, 1);
  }
  function move(p) {
    const u = hit(p);
    gap.t = u === null ? REST : 2 + u * (wide - 2);
    read.textContent = u === null ? "rest" : Math.round(gap.t) + " mm";
    B.wake();
  }
  read.textContent = "rest";
  bag.add(pointer(stage, { move, leave: () => { gap.t = REST; read.textContent = "rest"; B.wake(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { wide = v; }, destroy: bag.dispose };
}

hairline({
  name: "doubleglazing",
  means: "Two panes in a window frame: the pointer across the window slides them together or apart, setting the cavity.",
  rules: [1, 3, 5, 8],
  range: [12, 20, 22],
  tour: [[150, 160], [200, 170], [250, 180], null],
  mount,
});

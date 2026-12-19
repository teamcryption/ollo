/**
 * Drywall lifter: a four-legged base on casters, a telescoping mast with a
 * crank wheel on its side, and a cradle at the top whose hooked arms hold a
 * ceiling panel flat. The pointer's height over the figure is where the panel
 * should go: the crank turns, the inner mast slides out and the panel rises on
 * a spring. At rest the panel is a little way up and the crank wheel is bright.
 * The slider is how stiffly the lift follows.
 *
 * The pattern: a continuous lift (terrain's spring); the hit is the pointer's
 * screen height against the rest frame, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const MAST = 52, LIFT = 36, LEG = 40, PW = 38, PD = 24, AW = 50, REST = 12, CZ = 24, CR = 8;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  const top = MAST + LIFT + 14;
  fit(C, [[-LEG, -LEG, 0], [LEG, LEG, 0], [LEG, -LEG, 0], [-LEG, LEG, 0], [-AW, -PD, top], [AW, PD, top], [AW, -PD, top], [-AW, PD, top]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const at = (ring, cx, cy) => ring.map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));
  const box = (s, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.7) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // the base: casters, four legs, the hub
  for (const [cx, cy] of [[-LEG + 3, 0], [0, -LEG + 3], [LEG - 3, 0], [0, LEG - 3]])
    put(solid(g), prism(P, front, at(circ(3.5, 20), cx, cy), at(circ(2.6, 20), cx, cy), 0, 5));
  box(solid(g), -LEG, -2.5, -6, 2.5, 5, 9);
  box(solid(g), -2.5, -LEG, 2.5, -6, 5, 9);
  box(solid(g), 6, -2.5, LEG, 2.5, 5, 9);
  box(solid(g), -2.5, 6, 2.5, LEG, 5, 9);
  put(solid(g), prism(P, front, circ(9, 32), circ(7.8, 32), 4, 11));
  box(solid(g), -4, -4, 4, 4, 11, MAST, 2, 1);

  // the crank wheel on the mast's near side, a disc in the y–z plane
  const disc = (x, r, cy, cz) => Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2; return P(x, cy + r * Math.cos(a), cz + r * Math.sin(a)); });
  const wheel = solid(g);
  wheel.sil.setAttribute("d", poly(hull(disc(4.5, CR, 0, CZ).concat(disc(7, CR, 0, CZ)))));
  wheel.cr.setAttribute("d", poly(disc(7, CR - 1.4, 0, CZ)));
  const spokes = mk("path", { class: "nf lo" }, g), knob = solid(g);

  // what moves: inner mast, the cradle's bar, two arms, four hooks and the panel
  const inner = solid(g), bar = solid(g), armF = solid(g), armN = solid(g);
  const hookF = [solid(g), solid(g)], panel = solid(g), hookN = [solid(g), solid(g)];
  const tl = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const l = Math.round(tl.x * 100) / 100;
    if (l === last) return;
    last = l;
    const H = MAST + l + 4, a = l * 0.2;
    box(inner, -2.6, -2.6, 2.6, 2.6, MAST - 2, H - 3, 1.3, 0.6);
    let d = "";
    for (let k = 0; k < 3; k++) { const b = a + (k * Math.PI * 2) / 3; d += seg(P(7, 0, CZ), P(7, (CR - 1.4) * Math.cos(b), CZ + (CR - 1.4) * Math.sin(b))); }
    spokes.setAttribute("d", d);
    const ky = (CR - 1.2) * Math.cos(a), kz = CZ + (CR - 1.2) * Math.sin(a);
    knob.sil.setAttribute("d", poly(hull(disc(7, 1.7, ky, kz).concat(disc(14, 1.7, ky, kz)))));
    knob.cr.setAttribute("d", poly(disc(14, 1, ky, kz)));
    box(bar, -3, -18, 3, 18, H - 3, H);
    box(armF, -AW, -14, AW, -10, H, H + 3);
    box(armN, -AW, 10, AW, 14, H, H + 3);
    box(hookF[0], -AW, -14, -AW + 3, -10, H + 3, H + 10, 1.2, 0.5);
    box(hookF[1], -AW, 10, -AW + 3, 14, H + 3, H + 10, 1.2, 0.5);
    box(panel, -PW, -PD, PW, PD, H + 3, H + 5.5, 1.5, 1.2);
    box(hookN[0], AW - 3, -14, AW, -10, H + 3, H + 10, 1.2, 0.5);
    box(hookN[1], AW - 3, 10, AW, 14, H + 3, H + 10, 1.2, 0.5);
  }

  const B = register(stage, (dt) => { const m = stepS(tl, dt); draw(); return m; });
  bag.add(B.unregister);

  const yA = P(0, 0, MAST + 4)[1], yB = P(0, 0, MAST + LIFT + 4)[1], yG = P(LEG, LEG, 0)[1];
  function set(on, target) {
    tl.t = on ? target : REST;
    wheel.sil.classList.toggle("hi", !on);
    panel.sil.classList.toggle("hi", on);
    read.textContent = on ? (1.6 + (target / LIFT) * 2.2).toFixed(1) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      if (Math.abs(sx - 200) > 150 || sy < yB - 40 || sy > yG + 10) return set(false);
      set(true, clamp((yA - sy) / (yA - yB), 0, 1) * LIFT);
    },
    leave: () => set(false),
  }));
  bag.add(() => svg.replaceChildren());
  set(false);
  draw();
  return {
    set: (v) => { tl.k = 100 * v; tl.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "drywalllifter",
  means: "A drywall lifter: the crank turns, the mast slides out and the cradle lifts its panel to the pointer's height.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 115], [200, 70], [200, 200], null],
  mount,
});

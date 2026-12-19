/**
 * Karl Fischer titrator: a low bench unit carrying a tall burette syringe at
 * the back, its plunger standing out of a head cap, a delivery line over to a
 * stoppered titration cell at the front. The pointer is how far toward the
 * cell the reagent is sent: the plunger drives down, the burette's level
 * falls and the cell's rises. At rest a little has been dosed; the plunger
 * head is bright. The slider is the burette's volume.
 *
 * The pattern: a continuous reach on one axis (spotlights' spring); the hit
 * is on the plane of the unit's top, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZT = 14, BX = -18, BY = -6, RB = 8, B0 = ZT, B1 = 62, VX = 18, VY = 10, RV = 12, V1 = 42, STROKE = 30, REST = 0.25;
const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let ML = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-40, -26, 0], [40, 26, 0], [40, -26, 0], [-40, 26, 0], [BX, BY, B1 + 8 + STROKE], [VX, VY, V1 + 6]], 200, 168);
  const P = proj(C), front = facing(C);
  const at = (ring, z) => ring.map((q) => P(q.u, q.v, z));
  const half = (x, y, r, z) => open(at(disc(x, y, r, 48), z).filter((_, i) => { const t = (i / 48) * Math.PI * 2; return Math.cos(t - Math.PI / 4) > 0.05; }));
  const g = mk("g", {}, svg);
  const [ur, ui] = rings(-40, -26, 40, 26, 8, 2);
  put(solid(g), prism(P, front, ur, ui, 0, ZT));
  // the burette: foot, glass barrel, head cap
  put(solid(g), prism(P, front, disc(BX, BY, RB + 3), disc(BX, BY, RB + 2), B0, B0 + 4));
  put(solid(g), prism(P, front, disc(BX, BY, RB), disc(BX, BY, RB - 1), B0 + 4, B1));
  for (const z of [B0 + 14, B0 + 24, B0 + 34]) mk("path", { d: half(BX, BY, RB, z), class: "nf lo" }, g);
  const lvB = mk("path", { class: "nf" }, g);
  put(solid(g), prism(P, front, disc(BX, BY, RB + 2), disc(BX, BY, RB + 1), B1, B1 + 6));
  const rod = mk("path", { class: "sil" }, g), head = mk("path", { class: "sil hi" }, g), headTop = mk("path", { class: "nf lo" }, g);
  mk("path", { d: open([P(BX + 6, BY + 6, B1 + 3), P(2, 2, B1 + 8), P(VX - 2, VY - 2, V1 + 10), P(VX, VY, V1 + 4)]), class: "nf sil" }, g);
  // the cell: stirrer pad, vessel, stopper
  put(solid(g), prism(P, front, disc(VX, VY, RV + 4), disc(VX, VY, RV + 3), ZT, ZT + 3));
  put(solid(g), prism(P, front, disc(VX, VY, RV), disc(VX, VY, RV - 1), ZT + 3, V1));
  const lvV = mk("path", { class: "nf" }, g);
  put(solid(g), prism(P, front, disc(VX, VY, RV - 4), disc(VX, VY, RV - 5), V1, V1 + 5));

  const sp = spring(REST);
  let last = NaN, over = null;
  function draw() {
    const t = Math.round(sp.x * 1000) / 1000;
    if (t === last) return;
    last = t;
    const top = B1 + 6 + 3 + STROKE * (1 - t);
    rod.setAttribute("d", poly(hull(at(disc(BX, BY, 2.2, 16), B1 + 6).concat(at(disc(BX, BY, 2.2, 16), top)))));
    const hr = disc(BX, BY, 6, 32), hs = at(hr, top).concat(at(hr, top + 3));
    head.setAttribute("d", poly(hull(hs)));
    headTop.setAttribute("d", poly(at(disc(BX, BY, 5, 32), top + 3)));
    lvB.setAttribute("d", half(BX, BY, RB, B1 - 4 - (B1 - B0 - 12) * t));
    lvV.setAttribute("d", half(VX, VY, RV, ZT + 8 + (V1 - ZT - 14) * t));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over === null ? REST : over;
    read.textContent = over === null ? "rest" : (sp.t * ML).toFixed(1) + " ml";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZT);
      const dx = VX - BX, dy = VY - BY, d = ((x - BX) * dx + (y - BY) * dy) / (dx * dx + dy * dy);
      over = Math.abs(x) > 70 || Math.abs(y) > 60 ? null : clamp(d, 0, 1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { ML = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "karlfischer",
  means: "A Karl Fischer titrator: the burette plunger drives reagent over to the cell as the pointer moves toward it.",
  rules: [1, 3, 5, 8],
  range: [5, 10, 20],
  tour: [[188, 212], [222, 258], [206, 236], null],
  mount,
});

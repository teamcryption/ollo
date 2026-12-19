/**
 * Gambrel: a hoist post on a base plate, a jib arm with a pulley wheel at
 * its end, and a spreader bar hung from the rope by a two-leg sling, a hook
 * at each end. The pointer's height over the hoist is where the bar should
 * hang: it is hauled up or let down to it on a spring. At rest the bar hangs
 * a third of the way up, bright. The slider is how quickly the rope follows.
 *
 * The pattern: a continuous height (terrain's spring); the hit maps the
 * pointer's screen height onto a fixed vertical plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = -34, AX = 4, PZ = 110, WZ = 97, WR = 6, BL = 22, ZLO = 12, ZHI = 76, REST = 34;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[PX - 14, -14, 0], [PX + 14, 14, 0], [AX + BL + 5, 0, ZLO - 10], [AX - BL - 5, 0, ZLO - 10], [AX + 10, 3, PZ], [PX - 4, -4, PZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  // the post on its plate, the brace, and the hauling fall tied off at a cleat
  box(PX - 14, -14, PX + 14, 14, 4, 1.2, 0, 4);
  box(PX - 4, -4, PX + 4, 4, 2, 0.8, 4, PZ);
  mk("path", { class: "nf", d: seg(P(PX + 4, 0, 78), P(PX + 26, 0, PZ - 6)) }, g);
  mk("path", { class: "nf lo", d: seg(P(AX - WR, 0, WZ), P(PX + 4, 0, 44)) + seg(P(PX + 4, -3, 44), P(PX + 4, 3, 44)) }, g);
  // the pulley wheel, a disc in the x–z plane, under the jib arm
  const wheel = [];
  for (const y of [-1.5, 1.5]) for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; wheel.push(P(AX + WR * Math.cos(a), y, WZ + WR * Math.sin(a))); }
  mk("path", { class: "sil", d: poly(hull(wheel)) }, g);
  const hub = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; hub.push(P(AX + 1.6 * Math.cos(a), 1.5, WZ + 1.6 * Math.sin(a))); }
  mk("path", { class: "nf lo", d: poly(hub) }, g);
  box(PX - 4, -3, AX + 10, 3, 1.5, 0.6, PZ - 6, PZ);

  // the moving part: rope, sling, spreader bar and its hooks
  const ropeEl = mk("path", { class: "nf" }, g);
  const bar = solid(g);
  bar.sil.classList.add("hi");
  const hooks = mk("path", { class: "nf" }, g);
  const [bo, bi] = rings(AX - BL, -1.6, AX + BL, 1.6, 1.6, 0.6);
  let last = NaN;
  function draw(z) {
    const zr = Math.round(z * 100) / 100;
    if (zr === last) return;
    last = zr;
    const apex = P(AX, 0, zr + 13);
    ropeEl.setAttribute("d", seg(P(AX, 0, WZ - WR), apex) + seg(apex, P(AX - BL + 2, 0, zr + 3)) + seg(apex, P(AX + BL - 2, 0, zr + 3)));
    put(bar, prism(P, front, bo, bi, zr, zr + 3));
    let d = "";
    for (const s of [-1, 1]) {
      const x = AX + s * (BL - 2);
      d += open([P(x, 0, zr), P(x, 0, zr - 5), P(x + s * 0.6, 0, zr - 8), P(x + s * 3, 0, zr - 9.5), P(x + s * 4.8, 0, zr - 7)]);
    }
    hooks.setAttribute("d", d);
  }

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  draw(sp.x);

  // the hit: the pointer's screen height, read on the fixed plane y = 0 through the rope
  const o0 = P(AX, 0, 0), dz = o0[1] - P(AX, 0, 1)[1];
  const xa = P(AX - BL, 0, 0)[0] - 14, xb = P(AX + BL, 0, 0)[0] + 14;
  function set(z) {
    sp.t = z == null ? REST : clamp(z - 6, ZLO, ZHI);
    read.textContent = z == null ? "rest" : Math.round(sp.t * 2) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const z = (o0[1] - sy) / dz;
      set(sx >= xa && sx <= xb && z > ZLO - 16 && z < PZ ? z : null);
    },
    leave: () => set(null),
  }));
  set(null);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "gambrel",
  means: "A gambrel hoist: the spreader bar is hauled up its pulley rope, or let down, to the height of the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[209, 211], [209, 120], [209, 250], null],
  mount,
});

/**
 * Saj: a wide domed griddle on a low round burner, with a lip round its rim
 * and two grip tabs. A round of dough lies on the crown. The pointer is
 * where the hand pulls: the dough spreads across the dome toward it on a
 * spring, thinning out over the curve. At rest it is a small round, bright.
 * The slider is how far the dough can stretch.
 *
 * The pattern: a continuous aim on one surface (terrain's spring); the hit is
 * on the plane of the dome's crown, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RD = 60, HD = 18, ZB = 28, R0 = 13;
const domeZ = (r) => ZB + HD * (1 - Math.min(1, (r / RD) ** 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let MAX = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-RD - 10, -RD - 10, 0], [RD + 10, RD + 10, 0], [RD + 10, -RD - 10, 0], [-RD - 10, RD + 10, 0], [0, 0, ZB + HD + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(30, 48), circ(28, 48), 0, ZB - 2));
  const tab = (x0, y0, x1, y1) => { const [r, i] = rings(x0, y0, x1, y1, 3, 1); put(solid(g), prism(P, front, r, i, ZB - 3, ZB)); };
  tab(-RD - 9, -7, -RD + 6, 7);
  // the dome: rings up its curve, hulled, with the lip as its own band
  const pts = [];
  for (let i = 0; i <= 8; i++) { const r = RD * Math.cos((i / 8) * (Math.PI / 2)); pts.push(...circ(r, 72).map((q) => P(q.u, q.v, domeZ(r)))); }
  put(solid(g), prism(P, front, circ(RD + 2, 72), circ(RD, 72), ZB - 3, ZB));
  mk("path", { d: poly(hull(pts)), class: "sil" }, g);
  mk("path", { d: poly(circ(RD * 0.55, 72).map((q) => P(q.u, q.v, domeZ(RD * 0.55)))), class: "nf lo" }, g);
  tab(RD - 6, -7, RD + 9, 7);
  const dough = mk("path", { class: "sil hi" }, g);

  const tx = spring(4), ty = spring(-3);
  let last = "", over = null;
  function draw() {
    const key = tx.x.toFixed(2) + "," + ty.x.toFixed(2);
    if (key === last) return;
    last = key;
    const ext = Math.hypot(tx.x, ty.x), phi = Math.atan2(ty.x, tx.x), out = [];
    for (let i = 0; i < 64; i++) {
      const t = (i / 64) * Math.PI * 2, f = (1 + Math.cos(t - phi)) / 2;
      const r = R0 + ext * f * f * f + 1.5 * Math.sin(3 * t), x = r * Math.cos(t), y = r * Math.sin(t);
      out.push(P(x, y, domeZ(Math.hypot(x, y)) + 0.6));
    }
    dough.setAttribute("d", poly(out));
  }
  const B = register(stage, (dt) => { const a = stepS(tx, dt), b = stepS(ty, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget() {
    let x = 4, y = -3;
    if (over) { const r = Math.hypot(...over), e = clamp(r - R0, 0, MAX); x = (over[0] / (r || 1)) * e; y = (over[1] / (r || 1)) * e; }
    tx.t = x; ty.t = y;
    read.textContent = over ? Math.round((2 * R0 + Math.hypot(x, y)) / 2) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], ZB + HD * 0.6); over = Math.hypot(...q) > RD + 40 ? null : q; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { MAX = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "saj",
  means: "A domed saj griddle: the round of dough on its crown spreads across the dome toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [16, 38, 42],
  tour: [[150, 150], [214, 160], [250, 135], null],
  mount,
});

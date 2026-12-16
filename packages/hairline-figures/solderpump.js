/**
 * Desolder pump: a pump lying on the bench, a round barrel with a collar
 * crease, a tapered nozzle on its near end, a release button on top, and the
 * plunger rod with its knob coming out of the far end. The pointer, moved
 * back along the pump, pulls the plunger out on its spring, further the
 * further back it is, until it is cocked. At rest the plunger is part-way out
 * and the release button is bright. The slider is the stroke.
 *
 * The pattern: a continuous position along one axis; the hit is on the fixed
 * plane through the barrel's axis, which never moves.
 */
const {
  Cam, clamp, fit, hull, open, poly, prism, proj, rings, facing, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 7.5, ZC = 7.5, XB = 62, XN = 84, ROD = 6, KNOB = 8, REST = 10, N = 28;
// the camera looks from +x, +y and above: the side of a tube that faces it
const A0 = Math.atan2(0.5, 0.61);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stroke = value, over = null;
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[-(ROD + 40 + KNOB), -R, 0], [XN, R, 0], [-(ROD + 40 + KNOB), R, 2 * R], [XN, -R, 2 * R], [44, 0, 2 * R + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const ring = (x, r, a0 = 0, a1 = Math.PI * 2, n = N) => {
    const out = [];
    for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; out.push(P(x, r * Math.cos(a), ZC + r * Math.sin(a))); }
    return out;
  };
  const tube = (el, x0, x1, r0, r1) => el.sil.setAttribute("d", poly(hull(ring(x0, r0).concat(ring(x1, r1)))));
  const band = (x, r) => open(ring(x, r, A0 - Math.PI / 2 + 0.15, A0 + Math.PI / 2 - 0.15, 16));

  const knob = solid(g), rod = solid(g), barrel = solid(g), button = solid(g), nozzle = solid(g);
  tube(barrel, 0, XB, R, R);
  barrel.cr.setAttribute("d", band(12, R) + poly(ring(XB, R - 0.9)));
  const [br, bi] = rings(40, -2.6, 48, 2.6, 1.4, 0.6);
  put(button, prism(P, front, br, bi, 2 * R - 1, 2 * R + 2.6));
  tube(nozzle, XB, XN, 4.6, 1.2);
  nozzle.cr.setAttribute("d", band(XB + 3, 4));

  const sp = spring(REST);
  let drawn = NaN;
  function draw(d) {
    d = clamp(d, 0, stroke);
    if (d === drawn) return;
    drawn = d;
    const xe = -(ROD + d);
    tube(rod, xe, 2, 1.6, 1.6);
    tube(knob, xe - KNOB, xe, 4.6, 4.6);
    knob.cr.setAttribute("d", poly(ring(xe, 3.8)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function update() {
    const d = over === null ? REST : clamp((48 - over) * 0.45, 0, stroke);
    sp.t = d;
    knob.sil.classList.toggle("hi", over !== null);
    button.sil.classList.toggle("hi", over === null);
    read.textContent = over === null ? "rest" : Math.round(d) + " mm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, ZC);
      over = x > -70 && x < XN + 10 && Math.abs(y) < 24 ? x : null;
      update();
    },
    leave: () => { over = null; update(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  update();
  return { set: (v) => { stroke = v; update(); }, destroy: bag.dispose };
}

hairline({
  name: "solderpump",
  means: "A desolder pump: the plunger pulls back out of the barrel as the pointer moves back along it, until it is cocked.",
  rules: [1, 3, 5, 9],
  range: [20, 32, 40],
  tour: [[312, 213], [210, 156], [128, 111], null],
  mount,
});

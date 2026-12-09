/**
 * Doner grill: a vertical spit standing in a round drip tray, a tapered meat
 * cone stacked on it, wide at the top, and an upright burner panel standing
 * beside it with rows of heating elements on the face toward the meat. The
 * pointer's position across the grill is the heat: the panel slides in toward
 * the cone on a spring and more of its element rows burn bright. At rest the
 * panel stands back with one row lit. The slider is how quickly it follows.
 *
 * The pattern: a continuous value (terrain's spring) read from the pointer's
 * screen x against the fixed frame of the figure, never the moving panel.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RF = 11, RT = 19, Z0 = 14, Z1 = 64, ROWS = 6, XFAR = -40, XNEAR = -25, REST = 0.18;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[-24, -24, 0], [24, 24, 0], [24, -24, 0], [-24, 24, 0], [XFAR - 4, -16, 70], [0, 0, 84]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the burner panel: far side of the grill (smaller x), painted first
  const panel = solid(g), rowsLo = mk("path", { class: "nf lo" }, panel.g), rowsHi = mk("path", { class: "nf hi" }, panel.g);
  const heat = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, lastN = -1;
  function drawPanel(h) {
    const x0 = XFAR + (XNEAR - XFAR) * h, n = Math.round(h * ROWS);
    if (x0 === last && n === lastN) return;
    last = x0; lastN = n;
    const [r, i] = rings(x0, -15, x0 + 4, 15, 1.6, 0.6);
    put(panel, prism(P, front, r, i, 0, 66));
    let lo = "", hi = "";
    for (let k = 0; k < ROWS; k++) {
      const z = 24 + k * 7, s = seg(P(x0 + 4, -11, z), P(x0 + 4, 11, z));
      if (k < Math.max(1, n)) hi += s; else lo += s;
    }
    rowsLo.setAttribute("d", lo); rowsHi.setAttribute("d", hi);
  }

  // the drip tray, then the spit, the cone, and the spit's top with its cap
  const [tr, ti] = rings(-22, -22, 22, 22, 18, 1.6);
  put(solid(g), prism(P, front, tr, ti, 0, 5));
  put(solid(g), prism(P, front, circ(1.6, 12), circ(1, 12), 5, Z0));
  const foot = circ(RF, 40), top = circ(RT, 40), inner = circ(RT - 1.6, 40);
  const cone = solid(g);
  cone.sil.setAttribute("d", poly(hull(ringAt(P, foot, Z0).concat(ringAt(P, top, Z1)))));
  cone.cr.setAttribute("d", open(ringAt(P, run(inner, front), Z1)));
  const bands = [30, 46].map((z) => open(ringAt(P, run(circ(RF + (RT - RF) * (z - Z0) / (Z1 - Z0), 40), front), z))).join("");
  mk("path", { class: "nf lo", d: bands }, cone.g);
  put(solid(g), prism(P, front, circ(1.6, 12), circ(1, 12), Z1, 80));
  put(solid(g), prism(P, front, circ(4, 16), circ(3, 16), 80, 84));

  const B = register(stage, (dt) => { const m = stepS(heat, dt); drawPanel(clamp(heat.x, 0, 1)); return m; });
  bag.add(B.unregister);

  // the pick: the pointer's screen x across the grill's fixed span
  const L = P(XFAR, 15, 0)[0], R = P(22, -22, 0)[0];
  let on = false;
  function set(p) {
    on = !!p && p[0] > L - 30 && p[0] < R + 30 && p[1] > 20 && p[1] < 300;
    const h = on ? clamp((p[0] - L) / (R - L), 0, 1) : REST;
    heat.t = h;
    read.textContent = on ? "heat " + Math.round(h * 100) + "%" : "rest";
    B.wake();
  }
  set(null);
  bag.add(pointer(stage, { move: set, leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { heat.k = 100 * v; heat.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "kebabgrill",
  means: "A doner grill: the burner panel beside the meat cone slides closer and more of its element rows glow as the pointer moves across.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[140, 200], [200, 160], [270, 230], null],
  mount,
});

/**
 * Smart glasses: a big pair of glasses resting on a display stand, two
 * rounded lens rims joined by a bridge, temple arms running back and bending
 * down. Out of the near lens a thin display panel slides, tied to the lens by
 * dashed beams. The nearer the pointer comes to that lens, the farther the
 * panel slides out and up, on a spring. At rest it is part way out, bright.
 * The slider is how far it may travel.
 *
 * The pattern: a continuous reach (terrain's spring); the hit is the screen
 * distance to the lens's resting centre, which never moves.
 */
const {
  Cam, clamp, fit, hull, poly, prism, proj, facing, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZL = 64, LW = 30, LH = 22, YC = 19, REST = 0.42, PW = 28, PH = 18;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.05);
  const pc = (s) => [5 + 6 * s, YC + 42 * s, ZL + 26 * s];
  const e = pc(1);
  fit(C, [[-44, -26, 0], [12, 26, 0], [-56, -36, ZL + 12], [0, -36, ZL + 12], [e[0], e[1] + PW / 2, e[2] + PH / 2], [e[0], e[1] - PW / 2, e[2] - PH / 2]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // a ring in the glasses' plane (y, z), at depth x
  const at = (ring, x) => ring.map((q) => P(x, q.u, q.v));
  const plate = (ring, x0, x1, cls) => mk("path", { d: poly(hull(at(ring, x0).concat(at(ring, x1)))), class: cls }, g);
  const arm = (y) => {
    const z = ZL + 7, pts = [[1, z + 1.6], [-46, z + 1.6], [-56, z - 9], [-54, z - 11.5], [-46, z - 1.6], [1, z - 1.6]];
    mk("path", { d: poly(pts.map(([x, zz]) => P(x, y, zz))), class: "sil" }, g);
  };
  arm(-YC - LW / 2 + 1);
  { const [r, i] = rings(-44, -22, 12, 22, 7, 2); put(solid(g), prism(P, front, r, i, 0, 5)); }
  { const [r, i] = rings(-10, -3, -4, 3, 2, 0.8); put(solid(g), prism(P, front, r, i, 5, ZL - 6)); }
  { const [r, i] = rings(-12, -6, 0, 6, 2.5, 1); put(solid(g), prism(P, front, r, i, ZL - 8, ZL - 4)); }
  arm(YC + LW / 2 - 1);
  const lens = (y) => {
    const o = rrect(y - LW / 2, ZL - LH / 2, y + LW / 2, ZL + LH / 2, 9, 6);
    plate(o, -1, 2.5, "sil");
    mk("path", { d: poly(at(rrect(y - LW / 2 + 2.6, ZL - LH / 2 + 2.6, y + LW / 2 - 2.6, ZL + LH / 2 - 2.6, 7, 6), 2.5)), class: "nf lo" }, g);
  };
  lens(-YC);
  plate(rrect(-6, ZL + 3, 6, ZL + 7, 2, 3), -1, 2.5, "sil");
  lens(YC);

  const beams = mk("path", { class: "dash" }, g);
  const panel = mk("path", { class: "sil hi" }, g), rows = mk("path", { class: "nf lo" }, g);
  const s = spring(REST);
  let last = NaN;
  function draw() {
    if (s.x === last) return;
    last = s.x;
    const [x, y, z] = pc(s.x), o = rrect(y - PW / 2, z - PH / 2, y + PW / 2, z + PH / 2, 3, 4);
    panel.setAttribute("d", poly(hull(at(o, x).concat(at(o, x + 1.4)))));
    let r = "";
    for (const [dz, w] of [[4, 18], [0, 12], [-4, 15]]) r += seg(P(x + 1.5, y + PW / 2 - 4, z + dz), P(x + 1.5, y + PW / 2 - 4 - w, z + dz));
    rows.setAttribute("d", r);
    beams.setAttribute("d", seg(P(2.5, YC + LW / 2 - 3, ZL + LH / 2 - 3), P(x, y + PW / 2 - 2, z + PH / 2 - 2)) +
      seg(P(2.5, YC - LW / 2 + 3, ZL - LH / 2 + 3), P(x, y - PW / 2 + 2, z - PH / 2 + 2)));
  }
  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);

  const lc = P(0, YC, ZL);
  function aim(p) {
    s.t = p ? clamp(1.25 - Math.hypot(p[0] - lc[0], p[1] - lc[1]) / 150, 0.12, 1) * reach : REST;
    read.textContent = p ? Math.round(s.t * 40) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "smartglasses",
  means: "Smart glasses on a stand: a display panel slides out of the near lens, farther the closer the pointer comes.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[310, 250], [250, 200], [193, 157], null],
  mount,
});

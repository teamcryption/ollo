/**
 * Contact printer: a darkroom printing box with a glass window on top, a lamp
 * under it, and a glass lid hinged along the back edge. The pointer is where
 * the hand presses: toward the back the lid stands open, toward the front it
 * comes down on a spring, and once it lies shut the lamp under the glass
 * lights. At rest the lid stands half open, bright. The slider is how quickly
 * the lid follows.
 *
 * The pattern: a continuous angle (spring); the hit is on the box top's
 * plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, flatDot, hull, fillet, place, poly, prism, proj, rings, ringAt, rrect, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 88, D = 66, H = 26, LT = 2.5, REST = 52, MAX = 80;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], [0, 0, H + D + 4], [W, 0, H + D + 4]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, W, D, 6, 2);
  put(solid(g), prism(P, front, br, bi, 0, H));
  mk("path", { d: poly(ringAt(P, rrect(14, 12, W - 14, D - 12, 3, 4), H)), class: "nf lo" }, g);
  const lamp = flatDot(g, C, 3.4, "dot off");
  place(lamp, P(W / 2, D / 2, H));
  const lid = mk("path", { class: "sil" }, g), pane = mk("path", { class: "nf lo" }, g), grip = mk("path", {}, g);
  const a = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, on = false;

  // a point on the lid: u along the hinge, d away from it, w through the lid's thickness
  const at = (u, d, w, t) => P(u, d * Math.cos(t) - w * Math.sin(t), H + d * Math.sin(t) + w * Math.cos(t));
  function box(u0, u1, d0, d1, w0, w1, t) {
    const pts = [];
    for (const u of [u0, u1]) for (const d of [d0, d1]) for (const w of [w0, w1]) pts.push(at(u, d, w, t));
    const h = hull(pts);
    return poly(fillet(h, h.map(() => 2.5), 3));
  }
  function draw() {
    const deg = Math.round(a.x * 100) / 100;
    if (deg === last) return;
    last = deg;
    const t = (deg * Math.PI) / 180, w = Math.sin(t) * 0.61 < Math.cos(t) * 0.5 ? LT : 0;
    lid.setAttribute("d", box(1, W - 1, 0, D - 1, 0, LT, t));
    pane.setAttribute("d", poly(fillet([at(9, 8, w, t), at(W - 9, 8, w, t), at(W - 9, D - 9, w, t), at(9, D - 9, w, t)], [2, 2, 2, 2], 3)));
    grip.setAttribute("d", box(W / 2 - 12, W / 2 + 12, D - 1, D + 3, 0.5, LT + 2, t));
    // shut, the lamp is seen through the glass: it moves in front of the lid
    const shut = deg < 3;
    if (shut) grip.after(lamp); else lid.before(lamp);
    lamp.setAttribute("class", shut ? "dot m" : "dot off");
  }

  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    if (!on) a.t = REST;
    lid.classList.toggle("hi", true);
    read.textContent = on ? Math.round(a.t) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], H);
      on = x > -20 && x < W + 20 && y > -60 && y < D + 20;
      if (on) a.t = Math.round(MAX * (1 - clamp((y + 30) / (D + 10), 0, 1)));
      retarget();
    },
    leave: () => { on = false; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return {
    set: (v) => { a.k = 100 * v; a.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "contactprinter",
  means: "A darkroom contact printer: the glass lid comes down where the pointer presses, and the lamp under it lights once shut.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[271, 171], [177, 218], [231, 191], null],
  mount,
});

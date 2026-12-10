/**
 * Frame heater: the optician's warm-air box for bending frames, a rounded
 * block with a collar on top and a vent tube that slides up out of it, a
 * grille in its mouth and a lamp on the front. The pointer near the box
 * raises the vent on a spring and leans its mouth toward the pointer; the
 * tube's outline is bright while it works. At rest the vent sits low and the
 * lamp is bright. The slider is the reach.
 *
 * The pattern: a continuous answer to distance (terrain's falloff, clamped);
 * the hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const W = 38, D = 28, H = 26, CX = 0, CY = -4, RT = 11, REST = 9, RISE = 40, LEAN = 7;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-W, -D, 0], [W, D, 0], [W, -D, 0], [-W, D, 0], [CX - LEAN - RT, CY - LEAN - RT, H + 4 + REST + RISE], [CX + LEAN + RT, CY + LEAN + RT, H + 4 + REST + RISE]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-W, -D, W, D, 9, 2);
  put(solid(g), prism(P, front, br, bi, 0, H));
  put(solid(g), prism(P, front, disc(CX, CY, RT + 4), disc(CX, CY, RT + 2.5), H, H + 4));
  const lamp = flatDot(g, C, 2.2, "dot");
  place(lamp, P(W, 15, 12));
  const tube = mk("path", { class: "sil" }, g), mouth = mk("path", { class: "nf lo" }, g), grille = mk("path", { class: "nf lo" }, g);
  const hz = spring(REST), lx = spring(0), ly = spring(0);
  let last = "";

  function draw() {
    const key = hz.x.toFixed(2) + lx.x.toFixed(2) + ly.x.toFixed(2);
    if (key === last) return;
    last = key;
    const top = H + 4 + hz.x, tx = CX + lx.x, ty = CY + ly.x;
    tube.setAttribute("d", poly(hull(ringAt(P, disc(CX, CY, RT), H + 4).concat(ringAt(P, disc(tx, ty, RT), top)))));
    mouth.setAttribute("d", poly(ringAt(P, disc(tx, ty, RT - 1.6), top)));
    grille.setAttribute("d", poly(ringAt(P, disc(tx, ty, RT - 5), top)) + poly(ringAt(P, disc(tx, ty, 2), top)));
  }
  const B = register(stage, (dt) => { const a = stepS(hz, dt), b = stepS(lx, dt), c = stepS(ly, dt); draw(); return a || b || c; });
  bag.add(B.unregister);

  function answer(o, dir) {
    hz.t = REST + RISE * o;
    lx.t = dir[0] * LEAN * o; ly.t = dir[1] * LEAN * o;
    const on = o > 0;
    tube.classList.toggle("hi", on);
    lamp.setAttribute("class", on ? "dot m" : "dot");
    read.textContent = on ? `${Math.round(40 + 80 * o)} °C` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), dx = x - CX, dy = y - CY, d = Math.hypot(dx, dy) || 1;
      answer(clamp(1 - (d - 45) / (85 * reach), 0, 1), [dx / d, dy / d]);
    },
    leave: () => answer(0, [0, 0]),
  }));
  bag.add(() => svg.replaceChildren());
  answer(0, [0, 0]);
  draw();
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "frameheater",
  means: "A frame heater: as the pointer nears, the warm-air vent slides up out of the box and leans its mouth toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[207, 151], [250, 230], [160, 190], null],
  mount,
});

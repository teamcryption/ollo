/**
 * Skate sharpener: a bench grinder for skate blades, a long base with a
 * grinding wheel standing in it, a rail on two posts behind, and a blade
 * holder riding the rail with the blade's edge down on the wheel. The pointer
 * is where to draw the blade: the holder slides along the rail past the wheel
 * toward it, on a spring, the holder bright. At rest it waits left of the
 * wheel. The slider is how quickly the holder follows.
 *
 * The pattern: a continuous aim (terrain's spring) along one axis, read from
 * the ground plane, which never moves; the travel is clamped to the rail.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 18, WZ = 36, TOP = WZ + R, REST = -26, REACH = 34, HL2 = 22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-58, -20, 0], [58, 20, 0], [58, -20, 0], [-58, 20, 0], [-REACH - HL2 - 4, -16, TOP + 18], [REACH + HL2 + 4, 8, TOP + 18]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-58, -20, 58, 20, 7, 2);
  put(solid(g), prism(P, front, br, bi, 0, 18));
  // posts and rail, behind the wheel
  for (const x of [-50, 50]) { const [pr, pi] = rings(x - 2.5, -16.5, x + 2.5, -11.5, 2, 0.8); put(solid(g), prism(P, front, pr, pi, 18, TOP + 2)); }
  const [rr, ri] = rings(-56, -17, 56, -11, 2.4, 1);
  put(solid(g), prism(P, front, rr, ri, TOP + 2, TOP + 6));
  // the wheel: a disc on an axle along y
  const ring = (y, r, n = 48) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(r * Math.cos(t), y, WZ + r * Math.sin(t)); });
  mk("path", { class: "sil", d: poly(hull(ring(-5, R).concat(ring(5, R)))) }, g);
  mk("path", { class: "nf lo", d: poly(ring(5, R - 2.5)) }, g);
  mk("path", { class: "nf", d: poly(ring(5, 4, 24)) }, g);
  // the blade and its holder
  const blade = solid(g), holder = solid(g), clampK = mk("path", { class: "nf" }, g);
  holder.sil.classList.add("hi");
  const hx = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const x = Math.round(hx.x * 100) / 100;
    if (x === last) return;
    last = x;
    const [lr, li] = rings(x - HL2 - 5, -0.9, x + HL2 + 5, 0.9, 0.9, 0.3);
    put(blade, prism(P, front, lr, li, TOP, TOP + 8));
    const [hr, hi] = rings(x - HL2, -18, x + HL2, 7, 5, 2);
    put(holder, prism(P, front, hr, hi, TOP + 6, TOP + 15));
    clampK.setAttribute("d", poly(hull([[x - 6, -8], [x + 6, -8], [x + 6, 0], [x - 6, 0]].flatMap(([u, v]) => [P(u, v, TOP + 15), P(u, v, TOP + 19)]))));
  }
  const B = register(stage, (dt) => { const m = stepS(hx, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    hx.t = t ?? REST;
    const over = clamp(1 - Math.abs(hx.t) / (HL2 + 8), 0, 1);
    read.textContent = t == null ? "rest" : `${3450 - Math.round(over * 40) * 10} rpm`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TOP + 10);
      if (Math.abs(x) > 120 || Math.abs(y) > 100) return aim(null);
      aim(clamp(x, -REACH, REACH));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  aim(null);
  return { set: (v) => { hx.k = 100 * v; hx.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "skatesharpener",
  means: "A skate sharpener: the blade holder slides along its rail past the grinding wheel toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[207, 104], [150, 150], [262, 140], null],
  mount,
});

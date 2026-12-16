/**
 * Rail tensor: two rail ends on sleepers with a gap between them, a clamp
 * across each end and a hydraulic ram either side joining the clamps. The
 * nearer the pointer comes to the gap, the further the rams draw in and the
 * rail ends close up. At rest the gap stands open and the near ram's rod is
 * bright. The slider is the rams' reach.
 *
 * The pattern: a continuous value on a spring, falling off with distance; the
 * hit is on the ground plane.
 */
const {
  Cam, clamp, facing, fit, lerp, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 92, HMAX = 14, HMIN = 1, REST = 10, SL = [-76, -52, 52, 76];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.8);
  fit(C, [[-L, -26, 0], [L, 26, 0], [L, -26, 0], [-L, 26, 0], [0, -22, 17], [0, 22, 17]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (s, x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); };
  for (const sx of SL) box(solid(g), sx - 5, -26, sx + 5, 26, 2, 1, 0, 5);
  const farBody = solid(g), farRod = solid(g), railL = [solid(g), solid(g)], railR = [solid(g), solid(g)], nearBody = solid(g), nearRod = solid(g), clL = solid(g), clR = solid(g);
  nearRod.sil.classList.add("hi");
  const h = spring(REST);
  let last = NaN, over = false;

  function ram(body, rod, h, y) {
    const lx = -h - 13, rx = h + 10;
    box(body, lx, y - 4.5, lx + 20, y + 4.5, 4, 1.2, 6, 15);
    box(rod, lx + 20, y - 1.4, rx + 2, y + 1.4, 1.2, 0.5, 9.2, 11.8);
  }
  function draw(v) {
    if (v === last) return;
    last = v;
    ram(farBody, farRod, v, -18);
    box(railL[0], -L, -5, -v, 5, 1.5, 0.8, 5, 7); box(railL[1], -L, -2.4, -v, 2.4, 1.2, 0.7, 7, 14);
    box(railR[0], v, -5, L, 5, 1.5, 0.8, 5, 7); box(railR[1], v, -2.4, L, 2.4, 1.2, 0.7, 7, 14);
    ram(nearBody, nearRod, v, 18);
    box(clL, -v - 15, -23, -v - 8, 23, 2.5, 1, 15, 18);
    box(clR, v + 8, -23, v + 15, 23, 2.5, 1, 15, 18);
    read.textContent = over ? Math.round(2 * v) + " mm" : "rest";
  }

  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(h.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    const [x, y] = unproj(C, p[0], p[1], 0);
    over = Math.abs(x) < L + 6 && Math.abs(y) < 34;
    const f = clamp(1 - Math.abs(x) / (75 * reach), 0, 1);
    h.t = over ? lerp(HMAX, HMIN, f) : REST;
    last = NaN;
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => { over = false; h.t = REST; last = NaN; B.wake(); } }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "railtensor",
  means: "A rail tensor: as the pointer nears the gap, the rams draw the clamped rail ends together.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 1.5],
  tour: [[60, 128], [177, 154], [340, 206], null],
  mount,
});

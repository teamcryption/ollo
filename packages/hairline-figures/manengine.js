/**
 * Man engine: the rod of a mine's man engine rising out of the shaft collar,
 * three step platforms bolted to it, and beside it a post with three fixed
 * landings. The pointer, up and down the figure, strokes the rod: it rises
 * and falls on a spring, carrying its steps past the landings. At rest the
 * rod stands part way through its stroke, its top step the bright mark. The
 * slider is how quickly the rod follows (a stiffer or softer spring).
 *
 * The pattern: one continuous value (terrain's spring); the hit is on fixed
 * screen bands and the collar's plane, which never move.
 */
const {
  Cam, clamp, fit, facing, lerp, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZR = 100, LAND = [22, 52, 82], STEPS = [10, 40, 70], STROKE = 14, REST = 0.4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-30, -32, -5], [26, 26, -5], [26, -32, -5], [-30, 26, -5], [0, 0, ZR + STROKE + 4], [0, -26, ZR + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, parent = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(parent); put(s, prism(P, front, o, i, z0, z1)); return s; };
  // the shaft collar, the post and its landings, all behind the rod
  box(-30, -32, 26, 26, 4, 1.6, -5, 0);
  box(-4, -30, 4, -24, 1.6, 0.8, 0, ZR + 6);
  LAND.forEach((z) => box(-10, -24, 10, -7, 2, 1, z, z + 2.5));
  // the rod and its steps
  const rg = mk("g", {}, g), rod = solid(rg), steps = STEPS.map(() => solid(rg));
  steps[2].sil.classList.add("hi");
  const t = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const [ro, ri] = rings(-3.5, -3.5, 3.5, 3.5, 1.6, 0.8), [so, si] = rings(-10, 3.5, 10, 20, 2, 1);
  let drawn = NaN;
  function draw() {
    if (Math.abs(t.x - drawn) < 0.002) return;
    drawn = t.x;
    const o = t.x * STROKE;
    put(rod, prism(P, front, ro, ri, 0, ZR + o));
    steps.forEach((s, k) => put(s, prism(P, front, so, si, STEPS[k] + o, STEPS[k] + o + 2.5)));
  }
  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(); return m; });
  bag.add(B.unregister);

  const top = P(0, 0, ZR + STROKE)[1], bot = P(0, 0, 0)[1];
  function set(v) {
    t.t = v == null ? REST : v;
    read.textContent = v == null ? "rest" : (lerp(0, 3.6, v)).toFixed(1) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 0), dx = sx - P(0, 0, 0)[0];
      set(Math.abs(dx) > 90 || sy < top - 30 || (sy > bot && Math.hypot(x, y) > 60) ? null : clamp((bot - 20 - sy) / (bot - top - 40), 0, 1));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  draw(); set(null);
  return { set: (v) => { t.k = 100 * v; t.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "manengine",
  means: "A mine's man engine: the pointer strokes the rod up and down, carrying its steps past the fixed landings.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[188, 230], [184, 148], [190, 60], null],
  mount,
});

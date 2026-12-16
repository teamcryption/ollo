/**
 * Brick mould: a bottomless wooden frame with a handle at each end, over the
 * green brick it has just shaped on a sanded board. The pointer's height is
 * how far the mould is lifted: it rises off the brick on a spring, and the
 * read-out gives the lift. At rest it is just lifted, the brick bright.
 * The slider is the highest the mould goes.
 *
 * The pattern: a continuous lift (a spring); the hit is a fixed screen band,
 * and the walls are painted far, brick, near, so nothing shows through.
 */
const {
  Cam, clamp, fit, facing, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 40, BY = 20, BH = 12, T = 3, MH = 13, REST = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[-14, -10, -3], [54, 30, -3], [54, -10, -3], [-14, 30, -3], [-9, -3, 48 + MH], [49, 23, 48 + MH]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (s, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8) => { const [ri, ii] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, ri, ii, z0, z1)); };
  box(solid(g), -14, -10, 54, 30, -3, 0, 3, 1.6);
  const hF = solid(g), w1 = solid(g), w2 = solid(g);
  const brick = solid(g);
  box(brick, 0.5, 0.5, BX - 0.5, BY - 0.5, 0, BH, 1.5, 1);
  const w3 = solid(g), w4 = solid(g), hN = solid(g);
  const walls = [w1, w2, w3, w4];
  const sp = spring(REST);
  let last = NaN;

  function draw(z) {
    if (z === last) return;
    last = z;
    box(hF, -9, 7, -3, 13, z + 5, z + 9, 1.5, 0.6);
    box(w1, -T, -T, 0, BY + T, z, z + MH, 1, 0.6);
    box(w2, 0, -T, BX, 0, z, z + MH, 1, 0.6);
    box(w3, BX, -T, BX + T, BY + T, z, z + MH, 1, 0.6);
    box(w4, 0, BY, BX, BY + T, z, z + MH, 1, 0.6);
    box(hN, BX + T, 7, BX + 9, 13, z + 5, z + 9, 1.5, 0.6);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(Math.round(sp.x * 100) / 100); return m; });
  bag.add(B.unregister);

  function setTarget(p) {
    const over = !!p && p[0] > 50 && p[0] < 350 && p[1] > 30 && p[1] < 300;
    sp.t = over ? REST + clamp((260 - p[1]) / 170, 0, 1) * (max - REST) : REST;
    brick.sil.classList.toggle("hi", !over);
    for (const w of walls) w.sil.classList.toggle("hi", over);
    read.textContent = over ? Math.round(sp.t * 0.6) + " cm" : "rest";
    B.wake();
  }
  setTarget(null);
  bag.add(pointer(stage, { move: setTarget, leave: () => setTarget(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "brickmould",
  means: "A brick mould over its green brick: the frame lifts off the brick as the pointer rises, and the read-out gives the lift.",
  rules: [1, 3, 5, 6],
  range: [20, 34, 48],
  tour: [[200, 230], [200, 150], [200, 80], null],
  mount,
});

/**
 * Metal shaper: a column on a base, a long ram riding on top of it with the
 * tool head at its front, and a table with a workpiece below the head. The
 * pointer says where the tool should cut: the ram strokes forward toward it
 * on a spring, the head travelling over the work. At rest the ram is part way
 * out and bright. The slider is the longest stroke.
 *
 * The pattern: a continuous reach along one axis; the hit is the plane of the
 * ram's top, which never moves.
 */
const {
  Cam, clamp, fit, facing, prism, proj, rings, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const REST = 18, ZR = 52;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-22, 0, 0], [80, 36, 0], [80, 0, 0], [-22, 36, 0], [-22, 10, ZR + 10], [85, 26, ZR + 10], [85, 11, 30]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (s, x0, y0, x1, y1, z0, z1, r, b) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };

  box(solid(g), 0, 0, 80, 36, 0, 8, 4, 2);
  box(solid(g), 0, 4, 40, 32, 8, ZR, 5, 2);
  box(solid(g), 44, 2, 74, 34, 14, 28, 3, 1.4);
  box(solid(g), 52, 10, 68, 26, 28, 32, 2, 1);
  const ram = solid(g), head = solid(g), tool = solid(g);
  ram.sil.classList.add("hi");

  const e = spring(REST);
  let last = NaN, over = false;
  function draw() {
    const x = Math.round(e.x * 10) / 10;
    if (x === last) return;
    last = x;
    box(ram, -20 + x, 10, 40 + x, 26, ZR, ZR + 10, 3, 1.4);
    box(head, 30 + x, 11, 40 + x, 25, 38, ZR, 2.5, 1.2);
    box(tool, 33 + x, 15, 37 + x, 21, 33, 38, 1, 0.6);
  }

  const B = register(stage, (dt) => { const m = stepS(e, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim(v) {
    e.t = v;
    read.textContent = over ? Math.round(v * 4) + " mm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { const [x] = unproj(C, sx, sy, ZR + 5); over = true; aim(clamp(x - 50, 0, max)); },
    leave: () => { over = false; aim(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  aim(REST);
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "metalshaper",
  means: "A metal shaper: the ram strokes forward toward the pointer, carrying the tool head over the work.",
  rules: [1, 3, 5, 8],
  range: [20, 35, 45],
  tour: [[200, 150], [270, 143], [300, 175], null],
  mount,
});

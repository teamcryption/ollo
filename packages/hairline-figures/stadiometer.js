/**
 * Stadiometer: a standing platform with a measuring column at its back, a
 * scale on the column, and a head plate on a slider block. The pointer's
 * height over the platform is where the head plate should stop: it slides
 * down or up the column on a spring and the read-out gives the height in
 * centimetres. At rest the plate stands two thirds up, bright. The slider is
 * how quickly it follows.
 *
 * The pattern: a continuous slide on one axis, mapped from a fixed screen line.
 */
const {
  Cam, clamp, fit, facing, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZC = 132, ZMIN = 42, ZMAX = 118, REST = 92, B0 = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.74);
  fit(C, [[-32, -30, 0], [32, 30, 0], [32, -30, 0], [-32, 30, 0], [-28, -4, ZC + 2], [26, 0, ZMAX + 8]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-32, -30, 32, 30, 8, 2);
  put(solid(g), prism(P, front, br, bi, 0, B0));
  const [cr, ci] = rings(-28, -5, -18, 5, 2.5, 1);
  put(solid(g), prism(P, front, cr, ci, B0, ZC));
  let ticks = "";
  for (let z = 12, k = 0; z <= ZC - 6; z += 5, k++) ticks += seg(P(-18, k % 4 === 0 ? -3 : -1, z), P(-18, 2.5, z));
  mk("path", { d: ticks, class: "nf lo" }, g);
  const block = solid(g), plate = solid(g);
  plate.sil.classList.add("hi");
  const [kr, ki] = rings(-31, -8, -14, 8, 3, 1.2);
  const [pr, pi] = rings(-14, -6.5, 26, 6.5, 4, 1.4);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    put(block, prism(P, front, kr, ki, sp.x - 4, sp.x + 10));
    put(plate, prism(P, front, pr, pi, sp.x, sp.x + 2.4));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const base = P(10, 0, 0), zs = base[1] - P(10, 0, 1)[1];
  function aim(p) {
    let over = false;
    if (p && Math.abs(p[0] - base[0]) < 110) { over = true; sp.t = clamp((base[1] - p[1]) / zs, ZMIN, ZMAX); }
    if (!over) sp.t = REST;
    read.textContent = over ? `${Math.round(60 + sp.t * 1.2)} cm` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "stadiometer",
  means: "A height stadiometer: the head plate slides down its column toward the pointer and reads the height in centimetres.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[212, 174], [212, 90], [212, 140], null],
  mount,
});

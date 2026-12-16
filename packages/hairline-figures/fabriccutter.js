/**
 * Fabric cutter: an upright straight-knife cutter standing on a stack of
 * cloth, its base plate on the top layer, a standard rising to the motor and
 * its handle, and the vertical blade hanging from a carriage on the standard.
 * The pointer's height over the cutter sets how far the blade goes: low, and
 * the blade drops through the plate into the stack. At rest the blade hangs
 * just clear of the cloth, bright. The slider is how deep it can cut.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, seg,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const LT = 2.6, NL = 5, ZS = NL * LT, PZ = ZS + 2, BL = 24, MZ = 72, REST = PZ + 20;
const OFF = [[0, 0], [1.6, -1], [-1.2, 1.4], [2, 0.4], [0.4, -0.8]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let deep = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-2, -2, 0], [82, 48, 0], [82, -2, 0], [-2, 48, 0], [30, 16, MZ + 22], [52, 34, MZ + 22]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);

  // the cloth: a stack of layers, each laid a little off the one below
  OFF.forEach(([dx, dy], k) => put(solid(g), prism(P, front, ...rings(dx, dy, 80 + dx, 46 + dy, 3, 1), k * LT, (k + 1) * LT)));
  mk("path", { class: "nf lo", d: seg(P(4, 24.5, ZS), P(28, 24.5, ZS)) }, g);
  // the base plate on the top layer, the standard, the motor and its handle
  put(solid(g), prism(P, front, ...rings(28, 14, 58, 34, 4, 1.2), ZS, PZ));
  put(solid(g), prism(P, front, ...rings(35, 21, 41, 27, 2.4, 0.8), PZ, MZ));
  // the carriage that slides on the standard, and the blade hanging from it
  const blade = solid(g), car = solid(g);
  put(solid(g), prism(P, front, ...rings(29, 15, 51, 33, 6, 1.6), MZ, MZ + 14));
  put(solid(g), prism(P, front, ...rings(36, 22, 40, 26, 1.6, 0.6), MZ + 14, MZ + 19));
  put(solid(g), prism(P, front, ...rings(37, 12, 39, 36, 1, 0.4), MZ + 19, MZ + 22));

  const z = spring(REST);
  let last = NaN;
  function draw(b) {
    if (b === last) return;
    last = b;
    put(car, prism(P, front, ...rings(33, 19, 54, 29, 3, 1), b + BL - 2, b + BL + 5));
    put(blade, prism(P, front, ...rings(43, 23.4, 52, 25.6, 0.8, 0.4), Math.max(b, PZ), b + BL));
  }
  draw(REST);
  const B = register(stage, (dt) => { const m = stepS(z, dt); draw(z.x); return m; });
  bag.add(B.unregister);

  // the hit: a fixed screen band over the cutter; the pointer's height in it is the depth
  const [cx, top] = P(40, 24, MZ + 10), bot = P(40, 24, ZS)[1];
  let on = -2;
  const target = (f) => REST - f * (REST - ZS + deep);
  function set(f) {
    if (f === on) return;
    on = f;
    z.t = f < 0 ? REST : target(f);
    blade.sil.classList.toggle("hi", true);
    read.textContent = f < 0 ? "rest" : (Math.max(0, ZS - target(f)) * 0.5).toFixed(1) + " cm";
    B.wake();
  }
  set(-1);
  function hit([sx, sy]) {
    if (Math.abs(sx - cx) > 110 || sy < top - 20 || sy > bot + 40) return -1;
    return Math.round(clamp((sy - top) / (bot - top), 0, 1) * 20) / 20;
  }
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { deep = v; if (on >= 0) { z.t = target(on); B.wake(); } }, destroy: bag.dispose };
}

hairline({
  name: "fabriccutter",
  means: "An upright fabric cutter on a cloth stack: the lower the pointer, the further its vertical blade drops into the layers.",
  rules: [1, 3, 4, 5],
  range: [4, 8, 12],
  tour: [[200, 120], [205, 250], [200, 190], null],
  mount,
});

/**
 * Brulee iron: a ramekin of custard on a board, sugar grains on its crust,
 * and a caramelising iron above it, a heavy disc on a stem with a long
 * wooden grip. The pointer's height over the dish is how far the iron is
 * pressed: lower the pointer and the disc comes down onto the crust on a
 * spring, raise it and the disc lifts again. At rest the iron hangs half way,
 * bright. The slider is the iron's heat.
 *
 * The pattern: a continuous value on a spring, read from a static band.
 */
const {
  Cam, circ, clamp, fit, facing, flatDot, lerp, place, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RR = 24, RZ = 16, DR = 14, HMIN = RZ + 0.4, HMAX = 58, REST = 0.55;
const GRAINS = [[-10, -6], [6, -12], [12, 4], [-4, 10], [-14, 8], [2, -2], [14, -6]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let heat = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-38, -34, -4], [38, 34, -4], [38, -34, -4], [-38, 34, -4], [64, -4, HMAX + 33], [-DR, -DR, HMAX + 4], [64, 4, HMIN + 26]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-38, -34, 38, 34, 8, 2);
  put(solid(g), prism(P, front, br, bi, -4, 0));
  put(solid(g), prism(P, front, circ(RR, 48), circ(RR - 2.5, 48), 0, RZ));
  for (const [x, y] of GRAINS) place(flatDot(g, C, 1, "dot off"), P(x, y, RZ - 0.6));
  const disc = solid(g), stem = solid(g), rod = solid(g), grip = solid(g);
  disc.sil.classList.add("hi");
  const [rr, ri] = rings(0, -1.5, 32, 1.5, 1.5, 0.6), [gr, gi] = rings(30, -3.6, 64, 3.6, 3.2, 1.2);

  const h = spring(REST);
  let last = NaN, over = false;
  function draw() {
    const v = Math.round(h.x * 500) / 500;
    if (v === last) return;
    last = v;
    const z = lerp(HMIN, HMAX, v);
    put(disc, prism(P, front, circ(DR, 40), circ(DR - 1.6, 40), z, z + 4));
    put(stem, prism(P, front, circ(1.8, 12), null, z + 4, z + 28));
    put(rod, prism(P, front, rr, ri, z + 27, z + 30));
    put(grip, prism(P, front, gr, gi, z + 25.5, z + 31.5));
    const t = Math.round(20 + (heat - 20) * (1 - v) * (1 - v));
    read.textContent = over ? t + "°C" : "rest";
  }

  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);

  const cx = P(0, 0, 0)[0], yTop = P(0, 0, HMAX + 20)[1], yLow = P(0, 0, RZ)[1];
  function move([sx, sy]) {
    over = Math.abs(sx - cx) < 90 && sy > yTop - 40 && sy < yLow + 50;
    h.t = over ? clamp((yLow - sy) / (yLow - yTop), 0, 1) : REST;
    last = NaN; B.wake();
  }
  bag.add(pointer(stage, { move, leave: () => { over = false; h.t = REST; last = NaN; B.wake(); } }));
  bag.add(() => svg.replaceChildren());
  draw();
  return { set: (v) => { heat = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "bruleeiron",
  means: "A caramelising iron over a ramekin: lower the pointer and the hot disc presses onto the sugar crust; raise it and it lifts.",
  rules: [1, 3, 5, 8],
  range: [150, 190, 230],
  tour: [[200, 173], [200, 60], [200, 140], null],
  mount,
});

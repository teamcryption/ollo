/**
 * Hydraulic accumulator: a stout cylinder on a plinth between two guide
 * posts, its ram carrying a stack of three cast weights. The pointer is the
 * pump: the nearer it comes to the cylinder, the higher the pressure and the
 * higher the ram lifts the weights between the posts. At rest the weights sit
 * low on a short stroke of ram, bright. The slider is how quickly it rises.
 *
 * The pattern: a continuous value on a spring (terrain); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZT = 38, REST = 14, MAX = 34, WT = 7, PZ = ZT + MAX + 3 * WT + 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-32, -32, 0], [32, 32, 0], [32, -32, 0], [-32, 32, 0], [-24, 24, PZ + 3], [24, -24, PZ + 3]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, par = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };
  box(-32, -32, 32, 32, 7, 2, 0, 5);
  for (const [x, y] of [[-24, 24], [24, -24]]) { box(x - 2.6, y - 2.6, x + 2.6, y + 2.6, 2.4, 0.8, 5, PZ); box(x - 4, y - 4, x + 4, y + 4, 3.5, 1, PZ, PZ + 3); }
  put(solid(g), prism(P, front, circ(13, 40), circ(11.6, 40), 5, ZT));
  const ram = solid(g);
  ram.sil.classList.add("hi");
  const weights = [0, 1, 2].map(() => solid(g));

  const h = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const v = Math.round(h.x * 100) / 100;
    if (v === last) return;
    last = v;
    put(ram, prism(P, front, circ(5, 28), circ(4, 28), ZT - 1, ZT + v + 1));
    weights.forEach((w, k) => {
      const z0 = ZT + v + k * WT, [o, i] = rings(-18 + k, -18 + k, 18 - k, 18 - k, 5, 1.6);
      put(w, prism(P, front, o, i, z0 + 0.6, z0 + WT));
    });
  }
  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(s) {
    h.t = s == null ? REST : 17 + s * (MAX - 17);
    read.textContent = s == null ? "rest" : `${Math.round(900 + s * 2100)} psi`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x, y);
      set(d > 70 ? null : clamp(1 - d / 56, 0, 1));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { h.k = 100 * v; h.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "accumulator",
  means: "A weight-loaded hydraulic accumulator: the nearer the pointer, the higher the pressure and the higher the ram lifts its weights.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[115, 228], [200, 235], [285, 228], null],
  mount,
});

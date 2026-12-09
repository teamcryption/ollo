/**
 * Cardboard baler: a base, four corner posts, a head holding the ram, the
 * platen on the ram, and a loose stack of flattened cardboard on the base,
 * each sheet a little off square. The pointer's height says where the platen
 * stops: it rides down on a spring and, once it meets the stack, squeezes the
 * sheets together. At rest the platen hangs over the stack, bright. The
 * slider is how quickly the platen follows.
 *
 * The pattern: a continuous value (terrain's spring); the hit is the pointer's
 * screen height against the frame's rest ends, which never move.
 */
const { Cam, circ, clamp, facing, fit, prism, proj, rings, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const H = 100, ZS = 5, NAT = 38, PLOW = 22, REST = 66;
const JIT = [[-1, 1], [1.5, -0.5], [-2, -1], [0.5, 1.5], [2, 0], [-1.5, 0.5], [1, -1.5]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-33, -23, 0], [33, 23, 0], [33, -23, 0], [-33, 23, 0], [-33, -23, H + 14], [33, 23, H + 14]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, parent = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(parent); put(s, prism(P, front, o, i, z0, z1)); return s; };

  box(-32, -22, 32, 22, 4, 1.2, 0, ZS);
  const post = (x, y) => box(x - 3, y - 3, x + 3, y + 3, 3, 1, ZS, H);
  post(-29, -19); post(-29, 19); post(29, -19);
  const sheets = JIT.map(() => solid(g));
  const rod = solid(g), platen = solid(g);
  platen.sil.classList.add("hi");
  post(29, 19);
  box(-33, -23, 33, 23, 4, 1.4, H, H + 14);

  let last = NaN;
  function draw(pz) {
    const k = Math.round(pz * 20) / 20;
    if (k === last) return;
    last = k;
    const s = Math.min(1, (k - ZS) / NAT), step = (NAT / JIT.length) * s;
    JIT.forEach(([dx, dy], i) => {
      const [o, n] = rings(-24 + dx, -14 + dy, 24 + dx, 14 + dy, 2, 0.8), z0 = ZS + i * step;
      put(sheets[i], prism(P, front, o, n, z0, z0 + Math.max(1.2, step * 0.7)));
    });
    put(rod, prism(P, front, circ(3, 24), circ(2, 24), k + 4, H));
    const [o, n] = rings(-26, -16, 26, 16, 3, 1);
    put(platen, prism(P, front, o, n, k, k + 4));
  }

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer's height between the head and the base at rest
  const top = P(0, 0, H - 8), bot = P(0, 0, PLOW);
  function hit([sx, sy]) {
    if (Math.abs(sx - top[0]) > 110 || sy < top[1] - 60 || sy > bot[1] + 90) return null;
    return clamp(lerp(H - 8, PLOW, (sy - top[1]) / (bot[1] - top[1])), PLOW, H - 8);
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  function aim(z) {
    sp.t = z ?? REST;
    read.textContent = z == null ? "rest" : Math.round(z - ZS) + " cm";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(hit(p)), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "cardboardbaler",
  means: "A cardboard baler: the pointer's height sets the platen, which rides down onto the stack and squeezes the sheets.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[123, 63], [200, 161], [214, 301], null],
  mount,
});

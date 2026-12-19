/**
 * Batter depositor: a tapered hopper on an arm from its column, a nozzle
 * under it, a piston with a round cap above, and a pan with the deposit
 * spreading on it. The pointer, read by its height over the machine, pushes
 * the piston down; the deposit on the pan grows with the stroke. At rest the
 * piston is up, a small drop sits on the pan, and the cap is bright. The
 * slider is the spring's stiffness.
 *
 * The pattern: a continuous push (one spring); the hit is a fixed screen
 * band over the rest pose, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, circ, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZN = 24, ZH0 = 34, ZH1 = 58, ROD = 22, STROKE = 16, REST = 0.2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-26, -26, 0], [26, 26, 0], [26, -26, 0], [-26, 26, 0], [-42, -6, 0], [0, 0, ZH1 + ROD + 3], [-42, -6, 66]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  put(solid(g), prism(P, front, ...rings(-24, -24, 24, 24, 7, 1.2), 0, 3));
  put(solid(g), prism(P, front, ...rings(-44, -5, -38, 5, 2.4, 0.8), 0, 66));
  put(solid(g), prism(P, front, ...rings(-40, -3, -10, 3, 1.5, 0.6), 50, 55));
  const blob = solid(g);
  put(solid(g), prism(P, front, circ(2.6, 24), null, ZN, ZH0 + 1));
  // the hopper: wider at its top than its foot
  const foot = rrect(-7, -7, 7, 7, 3.5, 6), top = rrect(-15, -15, 15, 15, 6, 8), inner = rrect(-13.6, -13.6, 13.6, 13.6, 4.6, 8);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, ZH0).concat(ringAt(P, top, ZH1)))), crease: open(ringAt(P, run(inner, front), ZH1)) });
  const rod = solid(g), cap = solid(g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const v = sp.x;
    if (Math.abs(v - drawn) < 1e-4) return;
    drawn = v;
    const zt = ZH1 + ROD - STROKE * v, r = 3 + 13 * v, h = 1 + 5 * v;
    put(rod, prism(P, front, circ(2, 20), null, ZH1 - 1, zt));
    put(cap, prism(P, front, circ(7.5, 40), circ(6.5, 40), zt, zt + 3));
    put(blob, prism(P, front, circ(r, 40), circ(r - 1.2, 40), 3, 3 + h));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const [cx] = P(0, 0, 0), y0 = P(0, 0, ZH1 + ROD + 3)[1], y1 = P(0, 0, ZH0)[1];
  function set(v) {
    sp.t = v === null ? REST : v;
    blob.sil.classList.toggle("hi", v !== null);
    cap.sil.classList.toggle("hi", v === null);
    read.textContent = v === null ? "rest" : Math.round(v * 40) + " g";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => set(Math.abs(p[0] - cx) > 70 || p[1] < y0 - 30 || p[1] > P(0, 0, 0)[1] + 20 ? null : clamp((p[1] - y0) / (y1 - y0), 0, 1)),
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "depositor",
  means: "A batter depositor: the lower the pointer, the further the piston is pushed and the bigger the deposit on the pan.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 90], [200, 150], [200, 200], null],
  mount,
});

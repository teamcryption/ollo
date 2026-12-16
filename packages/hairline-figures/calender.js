/**
 * Calender: a stack of three bowls between two cheeks on a bed, the cloth
 * coming out of the lower nip. The lower the pointer sits over the stack, the
 * harder the top bowl presses: it comes down on a spring onto the middle bowl.
 * At rest it hangs a little open, bright. The slider is the most load it takes.
 *
 * The pattern: a continuous press (terrain's spring, on one height); the hit
 * reads the pointer's screen height against the fixed bed, never the bowl.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Y0 = 0, Y1 = 46, R1 = 12, R2 = 8, R3 = 11, Z1 = 16, Z2 = Z1 + R1 + R2, Z3 = Z2 + R2 + R3, GAP = 14, TOP = 80;
const REST = 0.2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-22, -14, 0], [66, 62, 0], [-22, 62, 0], [66, -14, 0], [0, -12, TOP + 6], [0, 60, TOP + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 1) => {
    const s = solid(par), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  // a bowl: a cylinder lying along y, its near end the crease
  const ring = (z, r, y) => Array.from({ length: 36 }, (_, i) => { const t = (i / 36) * Math.PI * 2; return P(r * Math.cos(t), y, z + r * Math.sin(t)); });
  const bowl = (s, z, r, y0 = Y0, y1 = Y1) => {
    put(s, { sil: poly(hull(ring(z, r, y0).concat(ring(z, r, y1)))), crease: poly(ring(z, r * 0.45, y1 + 0.2)) });
    return s;
  };
  const g = mk("g", {}, svg);
  box(g, -22, -14, 66, 62, 0, 4, 5, 2);
  box(g, -6, -10, 6, -4, 4, TOP, 2, 0.8);
  bowl(solid(g), Z1, R1);
  // the cloth, out of the lower nip toward the near end of the bed
  const [cr, ci] = rings(0, Y0 + 4, 60, Y1 - 4, 1.5, 0.6);
  put(solid(g), prism(P, front, cr, ci, Z1 + R1, Z1 + R1 + 0.8));
  bowl(solid(g), Z2, R2);
  const top = solid(g);
  top.sil.classList.add("hi");
  box(g, -6, 48, 6, 54, 4, TOP, 2, 0.8);
  // journals through the near cheek
  bowl(solid(g), Z1, 4, 54, 60);
  bowl(solid(g), Z2, 3.5, 54, 60);
  const jt = solid(g);
  box(g, -8, -12, 8, 56, TOP, TOP + 6, 2, 0.9);

  const f = spring(REST);
  let last = NaN;
  function draw() {
    const v = Math.round(f.x * 400) / 400;
    if (v === last) return;
    last = v;
    bowl(top, Z3 + GAP * (1 - v), R3);
    bowl(jt, Z3 + GAP * (1 - v), 4, 54, 60);
  }
  const B = register(stage, (dt) => { const m = stepS(f, dt); draw(); return m; });
  bag.add(B.unregister);

  const s0 = P(0, Y1 / 2, Z3 + GAP + R3)[1], s1 = P(0, Y1 / 2, Z1)[1], xs = [P(-22, 62, 0)[0], P(66, -14, 0)[0]];
  function set(t) {
    f.t = t === null ? REST : t * most;
    read.textContent = t === null ? "rest" : Math.round(f.t * 360) + " kN";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => (sx < xs[0] - 20 || sx > xs[1] + 20 ? set(null) : set(clamp((sy - s0) / (s1 - s0), 0, 1))),
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { most = v; }, destroy: bag.dispose };
}

hairline({
  name: "calender",
  means: "A calender's stack of bowls: the lower the pointer, the harder the top bowl comes down on the stack, pressing the cloth.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.7, 1],
  tour: [[200, 120], [222, 191], [207, 250], null],
  mount,
});

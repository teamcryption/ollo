/**
 * Rib spreader: a surgeon's rack retractor, a toothed bar with a fixed arm at
 * one end and a sliding arm worked by a winged crank, each arm carrying a
 * deep blade that hangs down. The pointer is the surgeon's hand: the nearer
 * it comes, the further the sliding arm runs along the rack, on a spring. At
 * rest the blades stand a little apart, the sliding arm bright. The slider is
 * the stiffness.
 *
 * The pattern: one continuous value from distance (terrain's falloff), the hit
 * tested against a fixed screen point, which never moves.
 */
const {
  Cam, clamp, fit, facing, open, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RL = 132, RZ0 = 22, RZ1 = 27, AL = 40, REST = 44, MIN = 30, MAX = 112;
const box = (P, front, el, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[0, -6, RZ1], [RL, -6, RZ1], [RL, AL + 4, 0], [0, AL + 4, 0], [MAX + 10, 0, 42]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the rack and its teeth
  box(P, front, solid(g), 0, -3, RL, 3, RZ0, RZ1, 1.5, 0.8);
  const teeth = [];
  for (let x = 12; x < RL - 4; x += 4) teeth.push(P(x, 3, RZ1), P(x + 2, 3, RZ1 + 2.5));
  teeth.push(P(RL - 4, 3, RZ1));
  mk("path", { class: "nf sil", d: open(teeth) }, g);
  // the fixed arm and its blade
  const blade = (el, x, s) => {
    box(P, front, solid(el), x - 2, AL - 18, x + 2, AL + 2, 2, RZ0, 1.2, 0.6);
    box(P, front, solid(el), x + s * 2 - (s > 0 ? 0 : 5), AL - 18, x + s * 2 + (s > 0 ? 5 : 0), AL + 2, 0, 3, 1.2, 0.6);
  };
  blade(g, 4, -1);
  box(P, front, solid(g), -2, -7, 10, AL + 3, RZ0, RZ1 + 1, 3, 1.2);
  const mv = mk("g", {}, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const x = sp.x;
    if (x === last) return;
    last = x;
    mv.replaceChildren();
    blade(mv, x + 4, 1);
    box(P, front, solid(mv), x - 2, -8, x + 10, AL + 3, RZ0 - 2, RZ1 + 2, 3, 1.2).sil.classList.add("hi");
    // the winged crank on its post
    box(P, front, solid(mv), x + 2, -3, x + 6, 1, RZ1 + 2, RZ1 + 10, 1.8, 0.6);
    box(P, front, solid(mv), x + 1, -10, x + 7, 8, RZ1 + 10, RZ1 + 13, 3, 1);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const M = P(RL / 2, AL / 2, RZ0 / 2);
  function aim(p) {
    const d = p ? Math.hypot(p[0] - M[0], p[1] - M[1]) : Infinity;
    const on = d < 200;
    sp.t = on ? MIN + (MAX - MIN) * clamp((180 - d) / 130, 0, 1) : REST;
    read.textContent = on ? Math.round(sp.t - 4) + " mm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "ribspreader",
  means: "A rib spreader: the sliding arm runs along the toothed rack, spreading the blades wider the nearer the pointer comes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[198, 151], [264, 240], [136, 80], null],
  mount,
});

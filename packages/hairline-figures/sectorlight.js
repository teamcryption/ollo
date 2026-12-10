/**
 * Sector light: a harbour sector lantern on its pedestal, a glazed drum under
 * a vented cap, and the sectors it throws on the water drawn as dashed rays
 * round it. The pointer is the boat's bearing: the lit sector swings round on
 * a spring to cover it, the one bright wedge. At rest the lit sector points
 * down the channel, left of the viewer. The read-out is the bearing in degrees.
 *
 * The pattern: a continuous aim (one spring on an angle, wrapped); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, circ, fit, facing, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R0 = 20, R1 = 66, REST = 112, N = 8;
const wrap = (a) => a - 360 * Math.round(a / 360);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  const ext = [];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; ext.push([R1 * Math.cos(a), R1 * Math.sin(a), 0]); }
  ext.push([0, 0, 50]);
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const at = (r, deg) => P(r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180), 0);
  let guides = "";
  for (let k = 0; k < N; k++) guides += seg(at(R0, (k * 360) / N + 22.5), at(R1, (k * 360) / N + 22.5));
  guides += poly(circ(R1, 72).map((q) => P(q.u, q.v, 0)));
  mk("path", { class: "nf dash", d: guides }, g);
  const wedge = mk("path", { class: "nf hi" }, g);
  const [pr, pi] = rings(-15, -15, 15, 15, 6, 1.6);
  put(solid(g), prism(P, front, pr, pi, 0, 12));
  put(solid(g), prism(P, front, circ(11, 40), circ(9.8, 40), 12, 15));
  const drum = solid(g);
  put(drum, prism(P, front, circ(9, 40), circ(8, 40), 15, 36));
  const band = (z) => open(circ(9, 40).filter(front).map((q) => P(q.u, q.v, z)));
  mk("path", { class: "nf lo", d: band(21) + band(29) }, g);
  put(solid(g), prism(P, front, circ(12, 40), circ(10.6, 40), 36, 39));
  put(solid(g), prism(P, front, circ(6, 24), circ(5, 24), 39, 43));
  put(solid(g), prism(P, front, circ(1.6, 12), null, 43, 49));
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 0.01) return;
    drawn = a;
    const half = 360 / N / 2, arc = [];
    for (let i = 0; i <= 12; i++) arc.push(at(R1 - 2, a - half + (i / 12) * half * 2));
    const inner = [];
    for (let i = 12; i >= 0; i--) inner.push(at(R0, a - half + (i / 12) * half * 2));
    wedge.setAttribute("d", poly(arc.concat(inner)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    const deg = over ?? REST;
    sp.t = sp.t + wrap(deg - sp.t);
    read.textContent = over == null ? "rest" : Math.round(((deg % 360) + 360) % 360) + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      over = r > R1 + 24 || r < 6 ? null : (Math.atan2(y, x) * 180) / Math.PI;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "sectorlight",
  means: "A harbour sector lantern: the lit sector on the water swings round to cover the pointer's bearing.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[306, 200], [63, 154], [200, 270], null],
  mount,
});

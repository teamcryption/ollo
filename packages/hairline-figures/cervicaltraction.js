/**
 * Cervical traction: a traction stand, a post and arm with two pulleys, the
 * rope running over them from a head halter on its spreader bar to a weight
 * bag. The pointer across the base sets the load: the bag sinks on a spring
 * and the halter rises by the same length of rope. At rest a light load
 * hangs, the bag bright.
 * The slider is how much rope a kilogram takes up.
 *
 * The pattern: a continuous input (spring on a height); the hit is on the
 * base's plane, which never moves.
 */
const {
  Cam, clamp, circ, fit, facing, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const AZ = 96, X1 = -6, X2 = 30, PR = 4.5, REST = 3;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-52, -32, 0], [52, 32, 0], [52, -32, 0], [-52, 32, 0], [-30, 0, AZ + 4], [44, 0, AZ + 4]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-52, -32, 52, 32, 8, 2);
  put(solid(g), prism(P, front, br, bi, 0, 6));
  const [pr, pi] = rings(-34, -5, -24, 5, 3, 1.2);
  put(solid(g), prism(P, front, pr, pi, 6, AZ + 4));
  const [ar, ai] = rings(-32, -3, 40, 3, 2, 0.8);
  put(solid(g), prism(P, front, ar, ai, AZ, AZ + 4));
  // the two pulleys, upright discs under the arm
  const wr = (x, y, r) => Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return P(x + r * Math.cos(t), y, AZ - PR + r * Math.sin(t)); });
  for (const x of [X1, X2]) {
    mk("path", { d: poly(hull(wr(x, -1.6, PR).concat(wr(x, 1.6, PR)))), class: "sil" }, g);
    mk("path", { d: poly(wr(x, 1.6, 1.4)), class: "nf lo" }, g);
  }
  const rope = mk("path", { class: "nf" }, g);
  const bar = solid(g), straps = mk("path", { class: "nf" }, g);
  const sack = solid(g), hook = mk("path", { class: "nf" }, g);
  sack.sil.classList.add("hi");

  const kg = spring(REST);
  let last = NaN;
  function draw() {
    if (kg.x === last) return;
    last = kg.x;
    const d = kg.x * 3 * amp, hz = 26 + d, bz = 46 - d;
    const top = AZ - PR;
    rope.setAttribute("d", open([P(X1 - PR, 0, hz + 3), P(X1 - PR, 0, top), P(X1 - PR * 0.7, 0, top + PR * 0.7), P(X1, 0, AZ), P(X2, 0, AZ), P(X2 + PR * 0.7, 0, top + PR * 0.7), P(X2 + PR, 0, top), P(X2 + PR, 0, bz + 24)]));
    const [r1, i1] = rings(X1 - PR - 2, -14, X1 - PR + 2, 14, 2, 0.7);
    put(bar, prism(P, front, r1, i1, hz, hz + 3));
    const u = [];
    for (let i = 0; i <= 12; i++) { const t = (i / 12) * Math.PI; u.push(P(X1 - PR, -7 * Math.cos(t), hz - 14 - 6 * Math.sin(t))); }
    straps.setAttribute("d", open([P(X1 - PR, -12, hz), ...u, P(X1 - PR, 12, hz)]));
    const bx = X2 + PR, [r2, i2] = rings(bx - 7, -7, bx + 7, 7, 6, 2);
    put(sack, prism(P, front, r2, i2, bz, bz + 20));
    hook.setAttribute("d", seg(P(bx, 0, bz + 20), P(bx, 0, bz + 24)));
  }

  const B = register(stage, (dt) => { const m = stepS(kg, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    kg.t = over == null ? REST : clamp(((over + 50) / 100) * 10, 0, 10);
    read.textContent = over == null ? "rest" : Math.round(kg.t) + " kg";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(x) > 62 || Math.abs(y) > 42 ? null : x;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { amp = v; last = NaN; draw(); }, destroy: bag.dispose };
}

hairline({
  name: "cervicaltraction",
  means: "A traction stand: the pointer across the base sets the load, the weight bag sinks and the head halter rises on the rope.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.2],
  tour: [[136, 196], [240, 248], [264, 260], null],
  mount,
});

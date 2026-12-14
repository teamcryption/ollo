/**
 * Langmuir trough: a long shallow trough on a base plate, two barriers
 * riding on carriages along a rail at the back, and the Wilhelmy balance
 * reaching over to dip its plate in the middle. The pointer along the trough
 * is how far the barriers close: both close in symmetrically to the
 * pointer's distance from the plate, on a spring, and the film they hold
 * between them is the bright outline. At rest the film is half compressed.
 * The slider is the spring's stiffness.
 *
 * The pattern: a continuous squeeze (terrain's spring, on one number); the hit
 * is the pointer on the trough's top plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, open, poly, prism, proj, rings, rrect, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XT = 82, YT = 24, TOP = 16, MIN = 14, MAX = 70, REST = 44;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[-92, -38, 0], [92, 36, 0], [92, -38, 0], [-92, 36, 0], [0, -32, 56]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (parent, x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(parent, prism(P, front, o, i, z0, z1)); };

  block(solid(g), -92, -38, 92, 36, 6, 1.6, 0, 6);
  block(solid(g), -88, -37, 88, -30, 2.5, 0.8, 6, 12);
  // the trough, its well and the film outline
  block(solid(g), -XT, -YT, XT, YT, 5, 1.4, 6, TOP);
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(-XT + 8, -YT + 7, XT - 8, YT - 7, 3, 4), TOP)) }, g);
  const film = mk("path", { class: "nf hi" }, g);
  // the barriers, each a carriage on the rail and a bar across the trough
  const bars = [-1, 1].map(() => ({ car: solid(g), bar: solid(g) }));
  // the balance: post, head, arm, wire and plate, painted last (nothing stands in front of it)
  const bal = mk("g", {}, g);
  block(solid(bal), -3, -35, 3, -30, 1.5, 0.6, 12, 42);
  block(solid(bal), -9, -38, 9, -26, 3, 1, 40, 52);
  block(solid(bal), -2, -26, 2, -4, 1, 0.4, 45, 49);
  mk("path", { class: "nf", d: seg(P(0, -5, 45), P(0, -5, 25)) }, bal);
  mk("path", { d: poly([P(-6, -5, 16), P(6, -5, 16), P(6, -5, 25), P(-6, -5, 25)]) }, bal);
  // keep the right barrier in front of the left, and the balance in front of both
  bars[0].car.g.after(bars[1].car.g);
  bars[0].bar.g.after(bars[0].car.g);

  const w = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const x = Math.round(w.x * 8) / 8;
    if (x === last) return;
    last = x;
    [-1, 1].forEach((s, k) => {
      const c = s * x;
      block(bars[k].car, c - 5, -38, c + 5, -28, 2, 0.8, 12, 22);
      block(bars[k].bar, c - 2.5, -32, c + 2.5, YT + 1, 1.4, 0.6, TOP - 1, TOP + 5);
    });
    film.setAttribute("d", poly(ringAt(P, rrect(-x + 3, -YT + 7, x - 3, YT - 7, 2, 4), TOP - 0.5)));
  }
  const B = register(stage, (dt) => { const m = stepS(w, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(x) {
    w.t = x == null ? REST : x;
    read.textContent = x == null ? "rest" : Math.round(72 * Math.pow(1 - (x - MIN) / (MAX - MIN), 1.6)) + " mN/m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TOP);
      set(Math.abs(x) > XT + 10 || Math.abs(y) > YT + 14 ? null : clamp(Math.abs(x), MIN, MAX));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { w.k = 100 * v; w.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "langmuirtrough",
  means: "A Langmuir trough: the two barriers close across the trough toward the pointer, squeezing the film around the plate.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[233, 175], [279, 209], [187, 163], null],
  mount,
});

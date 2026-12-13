/**
 * Flatbed knitter: a long needle bed with a comb of latch needles poking out
 * past its back edge, and the carriage riding on it, a rounded saddle with
 * the V of its cam track on top and a handle knob. The pointer sets where
 * along the bed the carriage is: it slides there on a spring and the needles
 * under it are pushed out, falling off with distance. At rest the carriage
 * sits a third of the way along, bright. The slider is the width of the
 * pushed-out zone.
 *
 * The pattern: a continuous position on a fixed plane (the bed's top).
 */
const {
  Cam, clamp, facing, fit, open, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 124, Y1 = 36, TOP = 8, N = 30, NX0 = 5, NS = 3.9, REST = 40, CW = 15;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[0, -14, 0], [X1, Y1, 0], [X1, -14, 0], [0, Y1, 0], [0, 10, TOP + 24], [X1, 10, TOP + 24]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the bed: one long rounded solid, the needle grooves dim on its top
  const [br, bi] = rings(0, 0, X1, Y1, 4, 1.4);
  const bed = solid(g);
  put(bed, prism(P, front, br, bi, 0, TOP));
  let grooves = "";
  for (let i = 0; i < N; i++) grooves += seg(P(NX0 + i * NS, 2, TOP), P(NX0 + i * NS, 13, TOP));
  grooves += seg(P(3, 16, TOP), P(X1 - 3, 16, TOP));
  mk("path", { class: "nf lo", d: grooves }, bed.g);

  // the needles: each a stem out past the back edge and a hook at its tip
  const needles = mk("path", { class: "nf" }, g);
  const carriage = solid(g), cam = mk("path", { class: "nf lo" }, carriage.g), knob = solid(g);
  const sx = spring(REST);
  let last = NaN;

  function draw(cx) {
    if (cx === last) return;
    last = cx;
    let d = "";
    for (let i = 0; i < N; i++) {
      const x = NX0 + i * NS, f = Math.exp(-((x - cx) ** 2) / (2 * reach * reach));
      const out = 2 + clamp(f, 0.09, 1) * 10;
      d += open([P(x, 6, TOP + 0.3), P(x, -out, TOP + 0.3), P(x, -out - 1.6, TOP + 1.6), P(x, -out + 0.6, TOP + 2.2)]);
    }
    needles.setAttribute("d", d);
    const [r, i] = rings(cx - CW, 5, cx + CW, Y1 + 3, 5, 1.6);
    put(carriage, prism(P, front, r, i, TOP, TOP + 11));
    const z = TOP + 11;
    cam.setAttribute("d", open([P(cx - 10, 10, z), P(cx, 26, z), P(cx + 10, 10, z)]) + seg(P(cx - 12, 30, z), P(cx + 12, 30, z)));
    const [kr, ki] = rings(cx - 3, 15, cx + 3, 23, 3, 1);
    put(knob, prism(P, front, kr, ki, z, z + 9));
  }

  const B = register(stage, (dt) => {
    const m = stepS(sx, dt);
    draw(Math.round(sx.x * 100) / 100);
    return m;
  });
  bag.add(B.unregister);
  carriage.sil.classList.add("hi");

  // the hit: the pointer on the bed's top plane, which never moves
  function hit([px, py]) {
    const [x, y] = unproj(C, px, py, TOP);
    if (x < -6 || x > X1 + 6 || y < -16 || y > Y1 + 6) return null;
    return clamp(x, CW - 2, X1 - CW + 2);
  }
  function set(x) {
    sx.t = x === null ? REST : x;
    read.textContent = x === null ? "rest" : Math.round((x / X1) * 100) + " cm";
    B.wake();
  }
  set(null);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "flatbedknitter",
  means: "A flatbed knitting machine: the carriage slides along the needle bed to the pointer, pushing out the needles beneath it.",
  rules: [1, 3, 5, 8],
  range: [4, 9, 16],
  tour: [[160, 140], [205, 165], [245, 185], null],
  mount,
});

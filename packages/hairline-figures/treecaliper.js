/**
 * Tree caliper: a forester's caliper round a standing trunk, a graduated beam
 * behind the tree, a fixed jaw on its left and a sliding jaw on a block. The
 * pointer, along the beam, slides the jaw: it follows on a spring and stops
 * shut against the bark. At rest the jaw stands a little open, the bright
 * mark. The slider is how quickly the jaw follows (a stiffer or softer spring).
 *
 * The pattern: one continuous value (terrain's spring); the hit is on the
 * fixed plane of the beam, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, open, prism, proj, rings, ringAt, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 14, YC = 18, ZT = 58, ZB = 32, X0 = -34, X1 = 58, JL = 38, SHUT = R + 0.5, OPEN = X1 - 6, REST = 30;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[X0, -5, ZB], [X1, -5, ZB], [-R, YC + R, 0], [X1, JL, ZB], [X0, JL, ZB], [0, YC - R, ZT]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the beam, with its graduation along the top
  const [br, bi] = rings(X0, -3, X1, 3, 1.5, 0.8);
  const beam = solid(g);
  put(beam, prism(P, front, br, bi, ZB, ZB + 3));
  let ticks = "";
  for (let x = -R; x <= X1 - 4; x += 4) ticks += seg(P(x, 0.4, ZB + 3), P(x, (x % 20 === 6 ? 2.6 : 1.6), ZB + 3));
  mk("path", { class: "nf lo", d: ticks }, beam.g);
  // the fixed jaw, behind the trunk on the left
  const [fr, fi] = rings(-R - 4, -3, -R - 1, JL, 1.2, 0.6);
  put(solid(g), prism(P, front, fr, fi, ZB, ZB + 3));
  // the trunk, sawn off above, with a few growth rings
  const tr = solid(g);
  put(tr, prism(P, front, circ(R, 56).map((q) => ({ ...q, v: q.v + YC })), circ(R - 1.2, 56).map((q) => ({ ...q, v: q.v + YC })), 0, ZT));
  const gr = [9, 5].map((r) => open(ringAt(P, circ(r, 40).map((q) => ({ ...q, v: q.v + YC })), ZT)) + "Z").join("");
  mk("path", { class: "nf lo", d: gr }, tr.g);
  // the sliding jaw and its block
  const block = solid(g), jaw = solid(g);
  jaw.sil.classList.add("hi");

  const s = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(s.x - drawn) < 0.01) return;
    drawn = s.x;
    const [kr, ki] = rings(s.x - 1, -5, s.x + 7, 5, 1.6, 0.8);
    put(block, prism(P, front, kr, ki, ZB - 1, ZB + 5));
    const [jr, ji] = rings(s.x + 1, -3, s.x + 4, JL, 1.2, 0.6);
    put(jaw, prism(P, front, jr, ji, ZB, ZB + 3));
  }
  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(x) {
    s.t = x == null ? REST : clamp(x, SHUT, OPEN);
    read.textContent = x == null ? "rest" : Math.round(s.t + R + 1) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, ZB);
      set(x < X0 - 6 || x > X1 + 14 || y < -24 || y > JL + 14 ? null : x);
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  draw(); set(null);
  return { set: (v) => { s.k = 100 * v; s.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "treecaliper",
  means: "A forester's caliper round a trunk: the pointer slides the jaw along the beam until it shuts on the bark.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[300, 205], [255, 190], [218, 174], null],
  mount,
});

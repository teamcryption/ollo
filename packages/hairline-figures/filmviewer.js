/**
 * Film viewer: an editing viewer, a low box with two film reels lying on its
 * top, the strip running between them past the gate, and a screen on its
 * front face. The pointer is the hand on the crank: as it travels along the
 * viewer the strip runs, both reels turn on a spring, and the screen lights.
 * At rest the strip is stopped part-way, the feed reel bright. The slider is
 * how quickly the film follows.
 *
 * The pattern: a continuous aim (a spring on the film's position); the hit is
 * on the floor's plane, which never moves.
 */
const {
  Cam, circ, fit, prism, proj, rings, rrect, poly, seg, unproj, spring, stepS, clamp, facing,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const BX = 24, BY = 40, BZ = 28, RY = 24, RR = 13, REST = 14, MAX = 96, GAP = 5;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-BX, -BY - 4, 0], [BX, BY + 4, 0], [BX, -BY - 4, BZ + 4], [-BX, BY + 4, BZ + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-BX, -BY, BX, BY, 5, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, BZ));
  const screen = mk("path", { class: "nf lo", d: poly(rrect(-BY + 14, 6, BY - 14, BZ - 5, 2.5, 4).map((q) => P(BX, q.u, q.v))) }, g);
  mk("path", { class: "nf lo", d: seg(P(9, -RY, BZ), P(9, RY, BZ)) + seg(P(15, -RY, BZ), P(15, RY, BZ)) }, g);
  const perfs = [];
  for (let i = 0; i < 8; i++) perfs.push(flatDot(g, C, 0.7, "dot off"));
  put(solid(g), prism(P, front, rings(7, -4, 17, 4, 1.5, 0.6)[0], null, BZ, BZ + 4));
  const reels = [-RY, RY].map((y) => {
    const s = solid(g);
    put(s, prism(P, front, disc(0, y, RR), disc(0, y, RR - 1.4), BZ, BZ + 2.5));
    const holes = [0, 1, 2].map(() => flatDot(g, C, 1.3, "dot m"));
    put(solid(g), prism(P, front, disc(0, y, 2.2, 16), null, BZ + 2.5, BZ + 4.5));
    return { y, s, holes };
  });
  const f = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    if (Math.abs(f.x - drawn) < 1e-3) return;
    drawn = f.x;
    perfs.forEach((d, i) => place(d, P(12, -RY + 6 + ((i * GAP + f.x * 0.8) % (8 * GAP)), BZ)));
    for (const r of reels) r.holes.forEach((d, i) => {
      const t = f.x * 0.12 + (i * Math.PI * 2) / 3;
      place(d, P(7.5 * Math.cos(t), r.y + 7.5 * Math.sin(t), BZ + 2.5));
    });
  }

  const B = register(stage, (dt) => { const m = stepS(f, dt); draw(); return m; });
  bag.add(B.unregister);
  function light(on) {
    screen.classList.toggle("hi", on); screen.classList.toggle("lo", !on);
    reels[0].s.sil.classList.toggle("hi", !on);
    B.wake();
  }
  const rest = () => { f.t = REST; read.textContent = "rest"; light(false); };

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (Math.abs(y) > BY + 24 || Math.abs(x) > BX + 40) return rest();
      const d = Math.round(clamp((y + BY + 10) * 1.0, 0, MAX));
      f.t = d; read.textContent = `${d} fr`; light(true);
    },
    leave: rest,
  }));
  bag.add(() => svg.replaceChildren());
  rest();
  draw();
  return { set: (v) => { f.k = 100 * v; f.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "filmviewer",
  means: "A film editing viewer: as the pointer runs along it the film winds between the two reels and the screen lights.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[292, 152], [200, 198], [126, 235], null],
  mount,
});

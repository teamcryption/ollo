/**
 * Erhu: one two-string fiddle standing upright, a small rounded drum at the
 * foot, a long neck with two pegs at the head, two strings down to the drum,
 * and the bow lying across between them. The pointer draws the bow: it slides
 * along its own length to follow, on a spring, and its hair stays bright.
 * At rest it is drawn partway. The slider is how far the bow may travel.
 *
 * The pattern: a continuous position along one line, read from the pointer's
 * place along the bow's rest line on screen, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TOP = 120, DZ0 = 8, DZ1 = 26, BZ = 36, BL = 84, SX = 3.4, REST = 16;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let REACH = value * 30, over = null;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-12, -12, 0], [12, 12, 0], [0, -BL / 2 - 40, BZ], [0, BL / 2 + 40, BZ], [0, 0, TOP + 4]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };
  const disc = (r, x = 0, y = 0) => circ(r, 28).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

  // foot, neck, drum, pegs, strings; the bow last, in front
  put(solid(g), prism(P, front, disc(4), disc(3), 0, DZ0));
  put(solid(g), prism(P, front, disc(2.4), disc(1.4), DZ0, TOP));
  block(-11, -11, 11, 11, 5, 1.6, DZ0, DZ1);
  block(-1.3, -9, 1.3, -1, 1, 0.4, TOP - 22, TOP - 19);
  block(-1.3, 1, 1.3, 9, 1, 0.4, TOP - 12, TOP - 9);
  mk("path", { class: "nf lo", d: seg(P(SX, -0.9, TOP - 8), P(SX, -0.9, DZ1)) + seg(P(SX, 0.9, TOP - 16), P(SX, 0.9, DZ1)) }, g);
  block(SX - 2, -4, SX + 1, 4, 0.8, 0.4, DZ1, DZ1 + 2.5);
  const stick = solid(g), hair = mk("path", { class: "nf lo" }, g), frog = solid(g);
  const s = spring(REST, { eps: 0.02 });
  let drawn = NaN;

  function draw() {
    const o = s.x;
    if (o === drawn) return;
    drawn = o;
    const y0 = -BL / 2 + o, y1 = BL / 2 + o;
    block(SX + 1.6, y0, SX + 3.6, y1, 1, 0.4, BZ + 2.5, BZ + 4.5, stick);
    hair.setAttribute("d", seg(P(SX, y0 + 1, BZ), P(SX, y1 - 6, BZ)) + seg(P(SX, y0 + 1, BZ), P(SX + 2.6, y0 + 1, BZ + 2.5)));
    block(SX - 0.5, y1 - 8, SX + 3.8, y1 - 2, 1.4, 0.5, BZ - 1.5, BZ + 2.5, frog);
  }
  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);

  // the bow's rest line on screen, and the box the figure spans
  const A = P(SX, 0, BZ), U = P(SX, 1, BZ), ux = U[0] - A[0], uy = U[1] - A[1], ul = Math.hypot(ux, uy);
  const box = [P(0, BL, BZ)[0], P(0, -BL, BZ)[0], P(0, 0, TOP + 8)[1], P(12, 12, 0)[1] + 10];

  function retarget() {
    s.t = over == null ? REST : clamp(over, -REACH, REACH);
    hair.setAttribute("class", "nf hi");
    read.textContent = over == null ? "rest" : Math.round(BL / 2 - s.t) + " cm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const inside = p[0] > box[0] && p[0] < box[1] && p[1] > box[2] && p[1] < box[3];
      over = inside ? ((p[0] - A[0]) * ux + (p[1] - A[1]) * uy) / (ul * ul) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { REACH = v * 30; if (over != null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "erhu",
  means: "An erhu with its bow between the strings: the bow slides along its length to follow the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.3],
  tour: [[265, 177], [243, 189], [144, 238], null],
  mount,
});

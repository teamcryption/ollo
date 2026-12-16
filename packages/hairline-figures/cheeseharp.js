/**
 * Cheese harp: an open rectangular vat of curd and a wire harp, a frame strung
 * with wires and a T handle, standing in the curd. The pointer is where the
 * harp should be along the vat: it sweeps there on a spring, swinging on its
 * pivot as it goes, and every wire leaves a cut line in the curd behind it.
 * At rest the harp stands a third of the way in, leaning back, bright.
 * The slider is how stiffly the harp follows.
 *
 * The pattern: a continuous position (terrain's spring); the hit is on the
 * curd's plane, which never moves.
 */
const {
  Cam, clamp, fillet, fit, facing, open, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -42, X1 = 42, Y0 = -20, Y1 = 20, H = 26, CURD = 21, WY = [-12, -6, 0, 6, 12], REST = -16, LEAN = 26;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.1);
  fit(C, [[X0, Y0, 0], [X1, Y1, 0], [X1, Y0, 0], [X0, Y1, 0], [-36, 0, 56], [36, 0, 56]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [outer, inner] = rings(X0, Y0, X1, Y1, 6, 2);
  // the vat's back: the whole solid, its open rim and the curd inside
  const back = solid(g);
  put(back, prism(P, front, outer, inner, 0, H));
  mk("path", { class: "nf lo", d: poly(ringAt(P, inner, H)) + poly(ringAt(P, rrect(X0 + 3, Y0 + 3, X1 - 3, Y1 - 3, 4, 6), CURD)) }, back.g);
  const cuts = mk("path", { class: "nf lo" }, g);
  // the harp: a frame plate in the y-z plane, wires, and a T handle
  const wires = mk("path", { class: "nf lo" }, g);
  const frame = mk("path", { class: "nf sil hi" }, g);
  const handle = mk("path", { class: "nf sil" }, g);
  // the vat's front wall, painted over the harp's foot, then its outline again
  const cover = mk("path", { class: "fo" }, g);
  const fr = run(outer, front);
  const nearRun = ringAt(P, fr, H), nearFoot = ringAt(P, fr, 0).reverse();
  cover.setAttribute("d", poly(nearRun.concat(nearFoot)));
  const edge = prism(P, front, outer, inner, 0, H);
  mk("path", { class: "nf sil", d: edge.sil }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(inner, front), H)) }, g);

  const hx = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;
  const ang = (x) => (-x / 36) * LEAN;
  function at(x, a, y, z) {
    const r = (a * Math.PI) / 180, dz = z - CURD + 8;
    return P(x + dz * Math.sin(r), y, CURD - 8 + dz * Math.cos(r));
  }
  function draw() {
    const x = Math.round(hx.x * 50) / 50;
    if (x === last) return;
    last = x;
    const a = ang(x), q = (y, z) => at(x, a, y, z);
    const outline = fillet([[-16, 4], [16, 4], [16, 40], [-16, 40]], [3, 3, 3, 3], 4);
    frame.setAttribute("d", poly(outline.map(([y, z]) => q(y, z))));
    wires.setAttribute("d", WY.map((y) => seg(q(y, 4), q(y, 40))).join(""));
    handle.setAttribute("d", seg(q(0, 40), q(0, 52)) + seg(q(-7, 52), q(7, 52)));
    cuts.setAttribute("d", x > X0 + 6 ? WY.map((y) => seg(P(X0 + 4, y, CURD), P(x, y, CURD))).join("") : "");
    read.textContent = over ? Math.round(Math.abs(a)) + "°" : "rest";
  }
  const B = register(stage, (dt) => { const m = stepS(hx, dt); draw(); return m; });
  bag.add(B.unregister);

  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, CURD);
      over = x > X0 - 8 && x < X1 + 8 && y > Y0 - 16 && y < Y1 + 16;
      hx.t = over ? clamp(x, -34, 34) : REST;
      last = NaN; B.wake();
    },
    leave: () => { over = false; hx.t = REST; last = NaN; B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  return {
    set: (v) => { hx.k = 100 * v; hx.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "cheeseharp",
  means: "A wire cheese harp in a vat of curd: it sweeps to where the pointer is, and its wires leave cut lines behind it.",
  rules: [1, 3, 5, 6, 8],
  range: [0.5, 1, 1.6],
  tour: [[160, 130], [244, 192], [205, 165], null],
  mount,
});

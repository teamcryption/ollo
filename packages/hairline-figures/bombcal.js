/**
 * Bomb calorimeter: a benchtop cabinet with a round water bucket well in its
 * top, a column standing at its back, and a lid head riding the column with
 * the steel bomb hanging under it. The pointer's height over the figure
 * raises the head, and the bomb lifts out of the bucket with it. At rest the
 * bomb just shows above the well and the cabinet's lamp is lit. The slider
 * is how far the head can rise.
 *
 * The pattern: one part lifting on a continuous spring; the hit is the
 * pointer's screen height, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, open, poly, prism, proj, rings, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 74, D = 60, TOP = 34, BX = 48, BY = 30, BR = 9, BH = 28, LMAX = 44, REST = 9, AH = 12;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const box = (P, front, x0, y0, x1, y1, z0, z1, r = 3, b = 1.2) => {
  const [o, i] = rings(x0, y0, x1, y1, r, b);
  return prism(P, front, o, i, z0, z1);
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.8);
  const ztop = TOP + 4 + LMAX + AH;
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], [4, 18, ztop + 16], [W - 10, 42, ztop], [6, 24, TOP + 84]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the cabinet, its feet line, display and lamp on the front
  put(solid(g), box(P, front, 0, 0, W, D, 0, TOP, 5, 1.8));
  const face = (x0, x1, z0, z1) => [P(x0, D, z0), P(x1, D, z0), P(x1, D, z1), P(x0, D, z1)];
  mk("path", { d: poly(face(10, 34, TOP - 16, TOP - 7)), class: "nf lo" }, g);
  mk("path", { d: open([P(W, 6, 5), P(W, D - 6, 5)]), class: "nf lo" }, g);
  const lp = P(48, D, TOP - 11.5);
  const lamp = mk("circle", { cx: lp[0], cy: lp[1], r: 2.4, class: "dot" }, g);
  const lp2 = P(56, D, TOP - 11.5);
  mk("circle", { cx: lp2[0], cy: lp2[1], r: 2, class: "dot off" }, g);
  // the bucket well, its lip, and the column the head rides
  mk("path", { d: poly(ringAt(P, disc(BX, BY, BR + 5, 40), TOP)), class: "nf" }, g);
  mk("path", { d: poly(ringAt(P, disc(BX, BY, BR + 3, 40), TOP)), class: "nf lo" }, g);
  put(solid(g), prism(P, front, disc(12, 30, 5.5), disc(12, 30, 4.3), TOP, TOP + 84));
  const bomb = solid(g), seam = mk("path", { class: "nf lo" }, g), head = solid(g);
  const knob = solid(g);

  const sp = spring(REST);
  let last = NaN;
  function draw(l) {
    if (l === last) return;
    last = l;
    const A = TOP + 4 + l, zb = Math.max(TOP, A - BH);
    put(bomb, prism(P, front, disc(BX, BY, BR), disc(BX, BY, BR - 1.4), zb, A));
    seam.setAttribute("d", A - 7 > TOP + 1 ? open(ringAt(P, run(disc(BX, BY, BR), front), A - 7)) : "");
    put(head, box(P, front, 2, 18, W - 10, 42, A, A + AH, 6, 1.6));
    put(knob, prism(P, front, disc(BX, BY, 4, 20), disc(BX, BY, 3, 20), A + AH, A + AH + 4));
  }
  draw(REST);

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const yB = P(BX, BY, TOP)[1], yT = P(BX, BY, ztop)[1];
  const xL = P(0, D, 0)[0] - 20, xR = P(W, 0, 0)[0] + 20;
  function move([sx, sy]) {
    if (sx < xL || sx > xR || sy < 6 || sy > 314) return leave();
    sp.t = clamp((yB - sy) / (yB - yT), 0, 1) * LMAX * reach;
    bomb.sil.classList.add("hi"); lamp.setAttribute("class", "dot m");
    read.textContent = Math.round(sp.t * 2) + " mm";
    B.wake();
  }
  function leave() {
    sp.t = REST;
    bomb.sil.classList.remove("hi"); lamp.setAttribute("class", "dot");
    read.textContent = "rest";
    B.wake();
  }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "bombcal",
  means: "A bomb calorimeter: raising the pointer lifts the lid head up its column and draws the steel bomb out of the water bucket.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[214, 170], [214, 115], [214, 50], null],
  mount,
});

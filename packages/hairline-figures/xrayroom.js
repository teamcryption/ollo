/**
 * X-ray room: an open-top cutaway on one slab, two thick back walls with a
 * window opening and a door gap, a wall detector stand, the patient table on
 * its pedestal, a lead screen with its window in the near corner, and the
 * tube stand behind the table: a column on a floor rail with an arm over the
 * table carrying the tube head and its collimator, a light field on the
 * table under it. The pointer's place along the table slides the column and
 * the head to it, on a spring. At rest the head sits off-centre, bright.
 * The slider is how far the stand may travel.
 *
 * The pattern: a continuous input (terrain's spring); the hit is on the table
 * top's plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, rrect, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 112, DP = 82, WH = 44, TZ = 20, MID = 52, REST = 33;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[0, 0, -4], [W, 0, -4], [W, DP, -4], [0, DP, -4], [0, 0, WH], [W, 0, WH], [0, DP, WH], [MID, 20, 58]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const blk = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.6, par = g) => {
    const [a, i] = rings(x0, y0, x1, y1, r, b), s = solid(par);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };

  blk(-2, -2, W, DP, -4, 0, 3, 1.4);
  // back wall with a door gap and lintel; left wall with a window opening
  blk(0, 0, 78, 5, 0, WH, 1, 0.5);
  blk(78, 0, 94, 5, 36, WH, 0.8, 0.4);
  blk(94, 0, W - 2, 5, 0, WH, 1, 0.5);
  blk(0, 5, 5, DP - 2, 0, 15, 1, 0.5);
  blk(0, 5, 5, 30, 15, 34, 0.8, 0.4);
  blk(0, 56, 5, DP - 2, 15, 34, 0.8, 0.4);
  blk(0, 5, 5, DP - 2, 34, WH, 1, 0.5);
  // wall detector stand
  blk(25, 5, 29, 8, 0, 18, 0.8, 0.4);
  blk(19, 5, 35, 10, 18, 38, 1.4, 0.7);
  // tube stand rail, then the column (behind the table)
  blk(14, 16, 92, 24, 0, 1.6, 1, 0.5);
  const col = solid(g);
  blk(44, 36, 62, 46, 0, TZ - 4, 2, 0.8);
  blk(21, 31, 86, 51, TZ - 4, TZ, 2.5, 1);
  const field = mk("path", { class: "nf dash" }, g);
  const coll = solid(g), head = solid(g), arm = solid(g);
  head.sil.classList.add("hi");
  // lead screen with its window, nearest
  blk(100, 22, 104, 58, 0, 40, 1.2, 0.6);
  mk("path", { d: poly(rrect(30, 22, 50, 34, 1.5, 3).map((q) => P(104, q.u, q.v))), class: "nf lo" }, g);

  const sp = spring(REST);
  let drawn = NaN;
  function draw(x) {
    if (Math.abs(x - drawn) < 1e-3) return;
    drawn = x;
    let [r, i] = rings(x - 3.5, 17, x + 3.5, 23, 1.6, 0.6);
    put(col, prism(P, front, r, i, 1.6, 58));
    [r, i] = rings(x - 2.5, 18, x + 2.5, 43, 1.2, 0.5);
    put(arm, prism(P, front, r, i, 46, 50));
    [r, i] = rings(x - 8.5, 34, x + 8.5, 48, 3.5, 1.2);
    put(head, prism(P, front, r, i, 35, 46));
    [r, i] = rings(x - 4.5, 37.5, x + 4.5, 44.5, 1.2, 0.6);
    put(coll, prism(P, front, r, i, 30, 36));
    field.setAttribute("d", poly(rrect(x - 9, 34, x + 9, 48, 1.5, 3).map((q) => P(q.u, q.v, TZ))));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function set(x) {
    const lo = MID - 22 * reach, hi = MID + 26 * reach;
    sp.t = x === null ? REST : clamp(x, lo, hi);
    read.textContent = x === null ? "rest" : `${Math.round((sp.t - (MID - 26)) * 2)} cm`;
    B.wake();
  }
  /** The pointer on the table top's plane; anywhere over the table and its aisle. */
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TZ);
    return x > 14 && x < 96 && y > 12 && y < 66 ? x : null;
  }
  set(null);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "xrayroom",
  means: "An X-ray room: the tube stand rides its rail behind the table, bringing the head over the place the pointer points to.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.7, 1],
  tour: [[170, 160], [234, 183], [200, 200], null],
  mount,
});

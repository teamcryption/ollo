/**
 * Riddling rack: the A-frame pupitre a champagne cellar turns bottles in, two
 * leaning boards meeting at the top, the front one drilled with two rows of
 * slanted holes, a bottle in each. The pointer picks a bottle by its hole: it
 * turns toward neck-down, and its neighbours follow less, staggered by
 * distance. At rest the bottles stand at uneven angles, one bright. The slider
 * is the stagger.
 *
 * The pattern: one of many on a face plane (depositboxes), picked from the
 * fixed hole centres, never from the bottles as drawn.
 */
const {
  Cam, fit, facing, hull, poly, proj, rad, rrect, tset, tval, tween, tdone,
  disposer, mk, pointer, register,
} = HL;

const LEAN = rad(16), SL = Math.sin(LEAN), CL = Math.cos(LEAN), H = 82, Y0 = -50, Y1 = 50, T = 4;
const ROWS = [30, 62], COLS = [-33, -11, 11, 33], L = 24, RB = 4.6, TOP = 74;
const REST = [24, 46, 32, 56, 38, 18, 52, 28], FAV = 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = 45 * value;
  const C = Cam(45, 0.5, 1.95);
  const fx = (y, h, off = 0) => [-h * SL - off * CL, y, 2 + h * CL - off * SL];
  const bx = (y, h, off = 0) => [-2 * H * SL + h * SL + off * CL, y, 2 + h * CL - off * SL];
  // the rack stands turned 22°, its front board half toward the viewer
  const R = ([x, y, z]) => [0.927 * x - 0.375 * y, 0.375 * x + 0.927 * y, z];
  fit(C, [fx(Y0, 0), fx(Y1, 0), bx(Y0, 0), bx(Y1, 0), fx(Y0, H), fx(Y1, H), [20, 0, ROWS[0] + 22], [20, 0, ROWS[1] + 22]].map(R), 200, 166);
  const P0 = proj(C), P = (x, y, z) => P0(...R([x, y, z]));
  const g = mk("g", {}, svg);
  const outline = rrect(Y0, 0, Y1, H, 5, 4), inset = rrect(Y0 + 2.2, 2.2, Y1 - 2.2, H - 2.2, 3, 4);
  for (const m of [bx, fx]) {
    const pts = outline.map((q) => P(...m(q.u, q.v))).concat(outline.map((q) => P(...m(q.u, q.v, -T))));
    mk("path", { d: poly(hull(pts)), class: "sil" }, g);
    mk("path", { d: poly(inset.map((q) => P(...m(q.u, q.v)))), class: "nf lo" }, g);
  }
  const bottles = [];
  [ROWS[1], ROWS[0]].forEach((h, ri) => COLS.forEach((y, ci) => {
    const k = (1 - ri) * 4 + ci, o = fx(y, h);
    const hole = Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return P(...fx(y + 6.2 * Math.cos(t), h + 6.2 * Math.sin(t))); });
    mk("path", { d: poly(hole), class: "nf lo" }, g);
    bottles[k] = { k, row: 1 - ri, col: ci, o, mid: P(...o), body: mk("path", { class: "sil" }, g), cap: mk("path", { class: "nf lo" }, g), tw: tween(REST[k]), last: NaN };
  }));

  function cyl(b, phi) {
    const a = rad(phi), d = [Math.cos(a), 0, Math.sin(a)], u = [0, 1, 0], v = [-Math.sin(a), 0, Math.cos(a)];
    const ring = (s, r) => Array.from({ length: 24 }, (_, i) => {
      const t = (i / 24) * Math.PI * 2, q = (j) => b.o[j] + d[j] * s + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
      return P(q(0), q(1), q(2));
    });
    b.body.setAttribute("d", poly(hull(ring(-2, RB).concat(ring(L, RB)))));
    b.cap.setAttribute("d", poly(ring(L, RB - 1.4)));
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const b of bottles) { const p = tval(b.tw, now); if (p !== b.last) { b.last = p; cyl(b, p); } if (!tdone(b.tw, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const b of bottles) {
      const dd = a < 0 ? 0 : Math.hypot(b.row - bottles[a].row, b.col - bottles[a].col), f = dd === 0 ? 1 : dd < 1.1 ? 0.45 : dd < 1.5 ? 0.2 : 0;
      tset(b.tw, a < 0 ? REST[b.k] : REST[b.k] + (TOP - REST[b.k]) * f, now, from < 0 ? 0 : Math.hypot(b.row - bottles[from].row, b.col - bottles[from].col) * stag);
      b.body.classList.toggle("hi", b.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : `${bottles[a].row + 1}·${bottles[a].col + 1} ${TOP}°`;
    B.wake();
  }
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    for (const b of bottles) { const dd = Math.hypot(b.mid[0] - sx, b.mid[1] - sy); if (dd < bd) { bd = dd; best = b.k; } }
    return bd < 36 ? best : -1;
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return {
    set: (v) => { stag = 45 * v; },
    destroy: bag.dispose,
  };
}

hairline({
  name: "riddlingrack",
  means: "A riddling rack: the pointer picks a bottle, it turns toward neck-down, and its neighbours follow less, staggered.",
  rules: [1, 2, 3, 5],
  range: [0.5, 1, 1.6],
  tour: [[191, 196], [239, 107], [160, 211], null],
  mount,
});

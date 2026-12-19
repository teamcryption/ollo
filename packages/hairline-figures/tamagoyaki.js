/**
 * Tamagoyaki pan: a square omelette pan with low rounded walls and a long
 * handle, a rolled omelette lying across it and the thin egg sheet still flat
 * ahead of the roll. The pointer is where the roll should go: it rolls along
 * the pan on a spring, taking up the sheet as it goes and growing fatter, the
 * spiral on its end turning with it. At rest the roll sits a little short of
 * the middle, bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous aim (terrain's spring, on a position); the hit is
 * on the plane of the pan's rim, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -30, X1 = 30, Y0 = -22, Y1 = 22, H = 5, FL = 1, RY = 19, XMIN = -20, XMAX = 16, REST = -6;
const rad = (x) => 3 + (x - XMIN) * 0.14;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[X0, Y0, 0], [X1, Y1, 0], [X0, Y1, 0], [X1, Y0, 0], [78, 0, 7], [XMIN, -RY, 22], [XMAX, -RY, 2 * rad(XMAX) + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the pan: one rounded solid, the rim's inset as its crease
  const outer = rrect(X0, Y0, X1, Y1, 5, 8), inner = rrect(X0 + 2.4, Y0 + 2.4, X1 - 2.4, Y1 - 2.4, 3, 8);
  put(solid(g), prism(P, front, outer, inner, 0, H));
  const sheet = solid(g);
  const roll = { sil: mk("path", { class: "sil hi" }, g), end: mk("path", { class: "nf lo" }, g), sp: mk("path", { class: "nf lo" }, g) };
  // the near wall again, over the roll's foot, so the roll sits inside the pan
  const oF = ringAt(P, run(outer, front), 0), iF = ringAt(P, run(inner, front), H);
  mk("path", { class: "fo", d: poly(oF.concat(iF.slice().reverse())) }, g);
  mk("path", { class: "nf sil", d: open(oF) }, g);
  mk("path", { class: "nf lo", d: open(iF) }, g);
  // the handle, nearest of all, with its hanging hole
  const [hr, hi] = rings(X1 - 2, -4, 80, 4, 4, 1);
  const handle = solid(g);
  put(handle, prism(P, front, hr, hi, 2, 7));
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(70, -1.6, 75, 1.6, 1.6, 4), 7)) }, handle.g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;

  function endRing(x, y, r) {
    const pts = [];
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; pts.push(P(x + r * Math.cos(a), y, FL + r + r * Math.sin(a))); }
    return pts;
  }
  function draw(x) {
    if (x === last) return;
    last = x;
    const r = rad(x);
    const [sr, si] = rings(x, -RY, X1 - 3, RY, 1, 0.5);
    put(sheet, prism(P, front, sr, si, FL, FL + 0.8));
    const near = endRing(x, RY, r);
    roll.sil.setAttribute("d", poly(hull(endRing(x, -RY, r).concat(near))));
    roll.end.setAttribute("d", poly(near));
    const turn = (x - XMIN) / 4.5, s = [];
    for (let i = 0; i <= 60; i++) {
      const t = i / 60, a = t * Math.PI * 2 * 2.2 - turn, q = r * (0.15 + 0.8 * t);
      s.push(P(x + q * Math.cos(a), RY, FL + r + q * Math.sin(a)));
    }
    roll.sp.setAttribute("d", open(s));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over ?? REST;
    read.textContent = over === null ? "rest" : Math.round(((over - XMIN) / 4.5) * 57.3) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, H);
      over = x < X0 - 8 || x > X1 + 10 || Math.abs(y) > Y1 + 8 ? null : clamp(x, XMIN, XMAX);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "tamagoyaki",
  means: "A square omelette pan: the rolled omelette rolls toward the pointer, taking up the flat egg sheet and growing fatter.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[215, 189], [141, 152], [194, 178], null],
  mount,
});

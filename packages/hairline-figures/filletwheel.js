/**
 * Fillet wheel: a bookbinder's brass fillet, a wheel on a short shaft with a
 * ferrule and a turned wooden grip, standing on a cover board. The pointer is
 * where the tooling should stop: the wheel rolls along the board to it on a
 * spring, laying a gold line behind it over the dashed guide. At rest the
 * wheel stands part way along, the gold line bright. The slider is how
 * quickly the wheel follows.
 *
 * The pattern: a continuous position (spotlights' spring); the hit is on the
 * board's top plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -60, X1 = 60, R = 15, TOP = 5, REST = -6;
const D = [-0.62, 0, 0.78].map((x, _, a) => x / Math.hypot(...a));

function lathe(P, c, d, prof, n = 28) {
  const a = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let u = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]];
  const m = Math.hypot(...u); u = u.map((x) => x / m);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  return prof.map(([o, r]) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + d[j] * o + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  }));
}
const outline = (rs) => poly(hull(rs.flat()));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  const hz = TOP + R + 66 * D[2], hx = 66 * D[0];
  fit(C, [[-74, -38, 0], [74, 38, 0], [74, -38, 0], [-74, 38, 0], [X0 + hx, 0, hz + 6], [X1 + R, 0, TOP + 2 * R]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-74, -38, 74, 38, 6, 2);
  put(solid(g), prism(P, front, br, bi, 0, TOP));
  mk("path", { d: seg(P(X0, 0, TOP), P(X1, 0, TOP)), class: "dash nf" }, g);
  mk("path", { d: seg(P(X0, -5, TOP), P(X0, 5, TOP)), class: "nf lo" }, g);
  const gold = mk("path", { class: "nf hi" }, g);
  const grip = mk("path", { class: "sil" }, g), gripEnd = mk("path", { class: "nf lo" }, g);
  const ferrule = mk("path", { class: "sil" }, g), shaft = mk("path", { class: "sil" }, g);
  const wheel = mk("path", { class: "sil" }, g), face = mk("path", { class: "nf lo" }, g);
  const spoke = mk("path", { class: "nf lo" }, g), hub = mk("path", {}, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;

  function draw() {
    const wx = sp.x;
    if (Math.abs(wx - last) < 0.01) return;
    last = wx;
    const c = [wx, 0, TOP + R];
    const gr = lathe(P, c, D, [[33, 4.2], [44, 5.4], [60, 5.2], [66, 3.6]]);
    grip.setAttribute("d", outline(gr));
    gripEnd.setAttribute("d", poly(gr[0]));
    ferrule.setAttribute("d", outline(lathe(P, c, D, [[26, 3], [33, 3]])));
    shaft.setAttribute("d", outline(lathe(P, c, D, [[4, 1.7], [27, 1.7]], 16)));
    const w = lathe(P, c, [0, 1, 0], [[-1.8, R], [1.8, R]], 44);
    wheel.setAttribute("d", outline(w));
    face.setAttribute("d", poly(lathe(P, c, [0, 1, 0], [[1.8, R - 2.2]], 44)[0]));
    const a = -(wx - X0) / R + 0.6;
    spoke.setAttribute("d", seg(P(wx + 4 * Math.cos(a), 1.8, c[2] + 4 * Math.sin(a)), P(wx + (R - 3) * Math.cos(a), 1.8, c[2] + (R - 3) * Math.sin(a))));
    hub.setAttribute("d", outline(lathe(P, c, [0, 1, 0], [[1.8, 3.6], [3.6, 3]], 20)));
    gold.setAttribute("d", seg(P(X0, 0, TOP), P(wx, 0, TOP)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over ?? REST;
    read.textContent = over == null ? "rest" : ((over - X0) / 10).toFixed(1) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TOP);
      over = Math.abs(y) < 60 && Math.abs(x) < 100 ? clamp(x, X0 + 4, X1) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "filletwheel",
  means: "A bookbinder's brass fillet on a cover board: the wheel rolls to the pointer and lays a gold line behind it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[160, 194], [237, 232], [270, 249], null],
  mount,
});

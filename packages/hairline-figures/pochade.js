/**
 * Pochade box: a painter's flat box with a palette and paint dabs inside, a
 * clasp on its front, and a lid hinged along its back edge with a panel held
 * on its inner face. The pointer's height over the box says how far the lid
 * opens: it hinges up and stands as an easel, on a spring. At rest the lid is
 * ajar and the clasp is bright. The slider is how quickly the lid follows.
 *
 * The pattern: a continuous angle on one hinge; the hit is the pointer's
 * screen height against the box's fixed rest box.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rad, rings, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 70, D = 50, H = 12, T = 3, AMAX = 110, REST = 32;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], [0, -20, H + 50], [W, -20, H + 50], [0, D, H]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the box and what it holds: a palette well and three dabs of paint
  const [br, bi] = rings(0, 0, W, D, 5, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, H));
  mk("path", { class: "nf lo", d: poly(rrect(5, 5, W - 5, D - 5, 3, 4).map((q) => P(q.u, q.v, H))) }, g);
  const dabs = [[14, 12], [24, 10], [34, 13]].map(([x, y]) => { const c = mk("circle", { r: 2.6, class: "dot off" }, g); const p = P(x, y, H); c.setAttribute("cx", p[0]); c.setAttribute("cy", p[1]); return c; });
  const clasp = mk("circle", { r: 2.6, class: "dot" }, g);
  const cp = P(W / 2, D, H - 3);
  clasp.setAttribute("cx", cp[0]); clasp.setAttribute("cy", cp[1]);
  mk("path", { class: "nf lo", d: poly(rrect(W / 2 - 5, H - 6, W / 2 + 5, H - 0.5, 1, 3).map((q) => P(q.u, D, q.v))) }, g);
  // the lid: a thin plate turning about the back edge, its panel on the inner face
  const lid = mk("path", { class: "sil" }, g), panel = mk("path", { class: "nf lo" }, g);
  const outline = rrect(0, 0, W, D, 5, 4), panelRing = rrect(9, 8, W - 9, D - 7, 1.5, 3);
  const at = (a, x, y, zl) => P(x, y * Math.cos(a) - zl * Math.sin(a), H + y * Math.sin(a) + zl * Math.cos(a));

  const s = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const deg = Math.round(s.x * 10) / 10;
    if (deg === last) return;
    last = deg;
    const a = rad(deg);
    lid.setAttribute("d", poly(hull(outline.map((q) => at(a, q.u, q.v, 0)).concat(outline.map((q) => at(a, q.u, q.v, T))))));
    panel.setAttribute("d", deg > 25 ? poly(panelRing.map((q) => at(a, q.u, q.v, -0.6))) : "");
  }
  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);

  const lo = P(W / 2, D, 0)[1], hi = P(W / 2, -16, H + 52)[1];
  const xs = [P(0, D, 0)[0], P(W, 0, 0)[0]];
  function aim(deg) {
    const on = deg !== null;
    s.t = on ? deg : REST;
    lid.classList.toggle("hi", on);
    clasp.setAttribute("class", on ? "dot off" : "dot");
    read.textContent = on ? Math.round(deg) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const inside = sx > xs[0] - 20 && sx < xs[1] + 20 && sy > hi - 20 && sy < lo + 24;
      aim(inside ? clamp((lo - sy) / (lo - hi), 0, 1) * AMAX : null);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  void dabs;
  return { set: (v) => { s.k = 100 * v; s.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "pochade",
  means: "A painter's pochade box: raise the pointer over it and the lid hinges up into an easel, its panel facing you.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 219], [200, 147], [205, 78], null],
  mount,
});

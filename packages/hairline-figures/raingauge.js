/**
 * Rain gauge: a glass tube on a square foot, a funnel on top, a column of
 * rain inside and tick marks up its front. The pointer over the gauge fills
 * the column toward the top; at rest it holds a little rain, bright. The
 * slider is how much rain falls.
 */
const { Cam, fit, facing, prism, proj, rings, circ, spring, stepS, disposer, mk, pointer, put, register, solid, open } = HL;
const disc = (x, y, r, n = 48) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const X = 22, Y = 22, R = 8, Z0 = 5, ZT = 66, REST = 18;
function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let fill = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[0, 0, 0], [44, 44, 0], [44, 0, 0], [0, 44, 0], [X, Y, ZT + 6]], 200, 160);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [fr, fi] = rings(0, 0, 44, 44, 6, 1.6);
  put(solid(g), prism(P, front, fr, fi, 0, Z0));
  put(solid(g), prism(P, front, disc(X, Y, R + 3), disc(X, Y, R + 1.6), Z0, Z0 + 3));
  const water = solid(g);
  water.sil.classList.add("hi");
  const tube = solid(g);
  tube.sil.classList.add("nf"); tube.cr.classList.add("nf");
  put(tube, prism(P, front, disc(X, Y, R), disc(X, Y, R - 0.8), Z0 + 3, ZT));
  const ticks = mk("path", { class: "nf lo" }, g);
  let d = "";
  const fx = X + R * Math.SQRT1_2, fy = Y + R * Math.SQRT1_2;
  for (let z = Z0 + 8, k = 0; z < ZT - 4; z += 4, k++) {
    const w = k % 3 === 0 ? 4 : 2;
    d += open([P(fx - w * 0.5, fy + w * 0.5, z), P(fx + w * 0.5, fy - w * 0.5, z)].map((p) => p)) + " ";
  }
  ticks.setAttribute("d", d);
  put(solid(g), prism(P, front, disc(X, Y, R + 6), disc(X, Y, R + 4.5), ZT, ZT + 6));
  const h = spring(REST);
  function draw(v) { put(water, prism(P, front, disc(X, Y, R - 1.2), disc(X, Y, R - 2), Z0 + 3, Z0 + 3 + v)); }
  draw(REST);
  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(h.x); return m; });
  bag.add(B.unregister);
  const mid = P(X, Y, (Z0 + ZT) / 2);
  let on = null;
  function set(v) {
    if (v === on) return; on = v;
    h.t = v ? REST + fill : REST;
    read.textContent = v ? "rain" : "rest";
    B.wake();
  }
  set(false);
  bag.add(pointer(stage, { move: ([x, y]) => set(Math.hypot(x - mid[0], y - mid[1]) < 95), leave: () => set(false) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { fill = v; if (on) { h.t = REST + v; B.wake(); } }, destroy: bag.dispose };
}
hairline({
  name: "raingauge",
  means: "A rain gauge: the pointer over it fills the glass tube with rain toward the funnel, and at rest it holds a little.",
  rules: [1, 3, 5, 6],
  range: [10, 34, 40],
  tour: [[200, 150], [216, 120], [186, 170], null],
  mount,
});

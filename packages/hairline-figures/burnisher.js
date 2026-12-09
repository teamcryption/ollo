/**
 * Edge burnisher: a round motor lying on its feet on a base plate, a short
 * shaft out of its near end, and on the shaft a wooden wheel with three
 * grooves of different widths round its rim. The pointer runs the motor: the
 * further right across the figure, the further the wheel turns, on a spring,
 * the grain on its face showing the turn, and the read-out gives the speed.
 * At rest the wheel stands still, bright. The slider is the top speed.
 *
 * The pattern: a continuous press read along one axis, pick by screen x
 * (aeolipile's), against the fixed box of the figure.
 */
const { Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const AY = 30, AZ = 27, RM = 13, RW = 17, W0 = 44, W1 = 64, REST = 0.5;
const GROOVES = [[48, 1], [53.5, 1.6], [59, 2.2]];
// a circle round the x axis at x, radius r; t from the near-top so the near half is one run
const ring = (x, r, n = 48) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [x, AY - r * Math.cos(t), AZ + r * Math.sin(t)]; });

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 3.15);
  const pts = [[-4, 12, 0], [46, 48, 0], [46, 12, 0], [-4, 48, 0], ...ring(0, RM, 8), ...ring(W1, RW, 8), ...ring(W0, RW, 8)];
  fit(C, pts, 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const drum = (x0, x1, r, cls) => {
    const a = ring(x0, r).map((q) => P(...q)), b = ring(x1, r).map((q) => P(...q));
    mk("path", { class: cls, d: poly(hull(a.concat(b))) }, g);
    mk("path", { class: "nf lo", d: poly(ring(x1 - 0.8, r - 1.2).map((q) => P(...q))) }, g);
  };
  block(-4, 12, 46, 48, 0, 4, 4, 1.5); // base plate
  block(6, 20, 34, 40, 4, 17, 3, 1.2); // feet
  drum(0, 36, RM, "sil"); // motor
  drum(36, W0, 2.6, "sil"); // shaft
  drum(W0, W1, RW, "sil hi"); // wheel
  // the grooves: the near half of a ring round the rim, deeper as they widen
  for (const [x, d] of GROOVES) {
    const near = ring(x, RW - d, 64).filter((p) => 0.612 * (p[1] - AY) + 0.5 * (p[2] - AZ) > 0);
    mk("path", { class: "nf lo", d: open(near.map((p) => P(...p))) }, g);
  }
  mk("path", { class: "nf lo", d: poly(ring(W1, 3.4, 24).map((q) => P(...q))) }, g); // the shaft's end in the hub
  const grain = mk("path", { class: "nf lo" }, g);

  let last = NaN;
  function draw(a) {
    const r = Math.round(a * 1000) / 1000;
    if (r === last) return;
    last = r;
    // the wood's grain on the face: parallel chords that turn with the wheel
    const c = Math.cos(r), s = Math.sin(r), G = (o, t) => P(W1, AY - (o * c - t * s), AZ + (o * s + t * c));
    let d = "";
    for (const o of [-11, -6, 6, 11]) { const h = Math.sqrt(14.6 * 14.6 - o * o); d += open([G(o, -h), G(o, h)]); }
    grain.setAttribute("d", d);
  }
  const sp = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const scr = pts.map((q) => P(...q)), xs = scr.map((q) => q[0]), ys = scr.map((q) => q[1]);
  const X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys);
  function hit([sx, sy]) {
    if (sx < X0 - 10 || sx > X1 + 10 || sy < Y0 - 10 || sy > Y1 + 10) return -1;
    return clamp((sx - X0 - 15) / (X1 - X0 - 30), 0, 1);
  }
  let cur = -1;
  function set(p) {
    cur = p;
    sp.t = p < 0 ? REST : REST + p * 3 * Math.PI;
    read.textContent = p < 0 ? "rest" : Math.round((p * top) / 50) * 50 + " rpm";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "burnisher",
  means: "An edge burnisher: a motor turns a grooved wooden wheel, further as the pointer runs right, and the read-out gives the speed.",
  rules: [1, 3, 5, 8],
  range: [1200, 1800, 3000],
  tour: [[277, 138], [317, 164], [85, 203], null],
  mount,
});

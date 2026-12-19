/**
 * Anaesthesia machine: a trolley on four casters with a drawer, a work
 * shelf, an upper unit with three flowmeter tubes and their floats, and an
 * arm out to the side holding the reservoir breathing bag. The pointer gives
 * a breath: the further right across the trolley, the fuller the bag swells
 * and the higher the floats ride, on a spring. At rest the bag hangs half
 * full, bright. The slider is the bag's size.
 *
 * The pattern: a continuous press read along one axis, pick by screen x.
 */
const {
  Cam, circ, clamp, facing, fit, flatDot, hull, place, poly, prism, proj, rings, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BAGX = 36, BAGY = -4, NZ = 84, REST = 0.3;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.2);
  const pts = [[-24, -18, 0], [24, 18, 0], [24, -18, 0], [-24, 18, 0], [0, -6, 104], [-20, 2, 104], [BAGX + 13, BAGY, 50], [BAGX, BAGY + 13, 50], [BAGX, BAGY, 30]];
  fit(C, pts, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 0.8) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  const face = (pl) => mk("path", { d: poly(pl), class: "nf lo" }, g);

  // casters far to near, the trolley body with a drawer, the shelf
  for (const [x, y] of [[-17, -13], [-17, 13], [17, -13], [17, 13]]) put(solid(g), prism(P, front, disc(x, y, 3), disc(x, y, 2.2), 0, 7));
  box(-20, -16, 20, 16, 7, 56, 3, 1.2);
  face([P(-15, 16.1, 44), P(15, 16.1, 44), P(15, 16.1, 52), P(-15, 16.1, 52)]);
  face([P(-15, 16.1, 30), P(15, 16.1, 30), P(15, 16.1, 40), P(-15, 16.1, 40)]);
  box(-24, -18, 24, 18, 56, 60, 2.5, 1);
  // the upper unit with its flowmeters, the arm out to the bag
  box(-20, -14, 18, 2, 60, 102, 3, 1.2);
  const floats = [0, 1, 2].map((k) => {
    const x = -14 + k * 7;
    face([P(x - 1.6, 2.1, 70), P(x + 1.6, 2.1, 70), P(x + 1.6, 2.1, 96), P(x - 1.6, 2.1, 96)]);
    return { x, d: flatDot(g, C, 1.2, "dot m"), base: [0.25, 0.5, 0.35][k] };
  });
  box(18, BAGY - 2, BAGX + 2, BAGY + 2, 92, 95, 1, 0.5);
  put(solid(g), prism(P, front, disc(BAGX, BAGY, 1.6, 12), disc(BAGX, BAGY, 1, 12), NZ, 92));
  const bagS = mk("path", { class: "sil hi" }, g), seam = mk("path", { class: "nf lo" }, g);

  const sp = spring(REST);
  let last = NaN;
  function draw(v) {
    const r = Math.round(v * 1000) / 1000;
    if (r === last) return;
    last = r;
    const rb = 5 + 8 * r, len = 26 + 10 * r, pts2 = [];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16, rr = Math.max(1.6, rb * (t < 0.25 ? 0.15 + 0.9 * t : Math.sqrt(Math.max(0, 1 - ((t - 0.62) / 0.4) ** 2))));
      pts2.push(...ringAt(P, disc(BAGX, BAGY, rr), NZ - t * len));
    }
    bagS.setAttribute("d", poly(hull(pts2)));
    const mz = NZ - len * 0.55;
    seam.setAttribute("d", seg(P(BAGX + rb * 0.72, BAGY + rb * 0.72, mz + len * 0.3), P(BAGX + rb * 0.72, BAGY + rb * 0.72, mz - len * 0.3)));
    for (const f of floats) place(f.d, P(f.x, 2.2, 72 + 22 * clamp(f.base + r * 0.6, 0, 1)));
  }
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
    sp.t = p < 0 ? REST : REST + p * (1 - REST);
    read.textContent = p < 0 ? "rest" : Math.round((p * top) / 50) * 50 + " ml";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "anaesthesia",
  means: "An anaesthesia machine: the pointer gives a breath, the reservoir bag swells on its arm and the flowmeter floats rise.",
  rules: [1, 3, 5, 8],
  range: [1000, 2000, 3000],
  tour: [[150, 240], [188, 105], [250, 250], null],
  mount,
});

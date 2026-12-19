/**
 * Sluicebox: a gold sluice box, a long open trough on four legs over a base
 * plate, cross riffles along its floor and water running down over them and
 * spilling off the low end. The pointer's height over the box sets the
 * tilt: the high end rises on a spring, the legs lengthen under it, and the
 * stream runs longer as the slope steepens. At rest it lies at a gentle
 * slope, the water bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous level (terrain's spring, on one angle); the hit
 * reads the pointer against the box's rest span on screen, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 60, W = 12, Z0 = 10, HW = 8, T0 = 2, T1 = 14, REST = 0.3;
const LEGS = [[-54, -9], [-54, 9], [54, -9], [54, 9]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  const rise = Math.tan((T1 * Math.PI) / 180) * 2 * X;
  fit(C, [[-66, -18, 0], [72, 18, 0], [72, -18, 0], [-66, 18, 0], [-X, -W, Z0 + rise + HW], [X, W, Z0 + HW]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [bo, bi] = rings(-66, -18, 72, 18, 4, 1.5);
  put(solid(g), prism(P, front, bo, bi, -4, 0));
  const legs = LEGS.map(() => solid(g));
  const fill = mk("path", { class: "fo" }, g), floor = mk("path", { class: "nf lo" }, g), riff = mk("path", { class: "nf" }, g);
  const water = mk("path", { class: "nf hi" }, g), nearSide = mk("path", { class: "fo" }, g), nearEnd = mk("path", { class: "fo" }, g);
  const outline = mk("path", { class: "nf sil" }, g), rim = mk("path", { class: "nf lo" }, g), spill = mk("path", { class: "nf hi" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  const tilt = (v) => T0 + v * (T1 - T0);

  function draw(v) {
    if (v === last) return;
    last = v;
    const tn = Math.tan((tilt(v) * Math.PI) / 180), zf = (x) => Z0 + (X - x) * tn;
    LEGS.forEach(([x, y], k) => { const [o, i] = rings(x - 1.6, y - 1.6, x + 1.6, y + 1.6, 0.8, 0.4); put(legs[k], prism(P, front, o, i, 0, zf(x))); });
    const c = (x, y, up) => P(x, y, zf(x) + (up ? HW : 0));
    const box = [c(-X, -W, 0), c(X, -W, 0), c(X, W, 0), c(-X, W, 0), c(-X, -W, 1), c(X, -W, 1), c(X, W, 1), c(-X, W, 1)];
    const sil = poly(hull(box));
    fill.setAttribute("d", sil);
    outline.setAttribute("d", sil);
    floor.setAttribute("d", poly([c(-X + 1, -W + 1, 0), c(X - 1, -W + 1, 0), c(X - 1, W - 1, 0), c(-X + 1, W - 1, 0)]));
    let r = "";
    for (let x = -46; x <= 50; x += 12) r += seg(P(x, -W + 1, zf(x) + 2), P(x, W - 1, zf(x) + 2));
    riff.setAttribute("d", r);
    // the stream: three wavy runs down the floor, longer as the slope steepens
    const len = 40 + v * 70;
    let w = "";
    for (const y of [-6, 0, 6]) {
      const pts = [];
      for (let x = X - 2 - len; x <= X - 2; x += 3) pts.push(P(x, y + Math.sin(x * 0.35 + y) * 1.2, zf(x) + 1));
      w += open(pts);
    }
    water.setAttribute("d", w);
    nearSide.setAttribute("d", poly([c(-X, W, 0), c(X, W, 0), c(X, W, 1), c(-X, W, 1)]));
    nearEnd.setAttribute("d", poly([c(X, -W, 0), c(X, W, 0), c(X, W, 1), c(X, -W, 1)]));
    rim.setAttribute("d", open([c(-X, W, 1), c(X, W, 1), c(X, -W, 1)]));
    let s = "";
    for (const y of [-5, 1, 7]) s += open([0, 1, 2, 3, 4, 5].map((i) => P(X + 1 + i * 1.6, y, zf(X) + HW * 0.25 - i * i * 0.35 * (0.6 + v))));
    spill.setAttribute("d", s);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer's height over the high end's rest span on screen
  const ylo = P(-X, 0, Z0)[1], yhi = P(-X, 0, Z0 + rise + HW)[1];
  const xl = P(-66, 18, 0)[0] - 10, xr = P(72, -18, 0)[0] + 10, yb = P(72, 18, 0)[1] + 10;
  function hit([sx, sy]) {
    if (sx < xl || sx > xr || sy < yhi - 20 || sy > yb) return null;
    return clamp((ylo - sy) / (ylo - yhi), 0, 1);
  }
  function setTilt(v) {
    sp.t = v ?? REST;
    read.textContent = v == null ? "rest" : Math.round(tilt(v)) + "°";
    B.wake();
  }
  setTilt(null);
  bag.add(pointer(stage, { move: (p) => setTilt(hit(p)), leave: () => setTilt(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "sluicebox",
  means: "A gold sluice box: the pointer's height tilts the trough up, and the water runs further down over the riffles.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 230], [150, 100], [200, 170], null],
  mount,
});

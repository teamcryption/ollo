/**
 * Gas holder: a round water tank with the domed bell floating in it, held
 * in a guide frame of ten columns tied by two girder rings. As the pointer
 * nears the holder the bell lifts inside the frame toward it, the nearer the
 * higher. At rest the bell stands part way up, bright. The slider is the
 * bell's full lift.
 *
 * The pattern: one object answering how near the pointer is (spring).
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, ringAt, run,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const RF = 46, RT = 42, RB = 38, ZW = 16, BH = 24, DOME = 12, ZF = 112, N = 10, REST = 8;
const disc = (r, n = 48, x = 0, y = 0) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let H = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-RF, -RF, 0], [RF, RF, 0], [RF, -RF, 0], [-RF, RF, 0], [0, 0, ZF], [-RF, -RF, ZF]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const cols = [];
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2 + 0.2; cols.push([RF * Math.cos(a), RF * Math.sin(a)]); }
  const column = ([x, y]) => put(solid(g), prism(P, front, disc(2, 12, x, y), disc(1.2, 12, x, y), 0, ZF));
  const arcs = (upper) => mk("path", { class: "nf", d: [60, ZF].map((z) => {
    const c = P(0, 0, z), pts = ringAt(P, disc(RF, 72), z).filter((q) => (upper ? q[1] <= c[1] : q[1] >= c[1])).sort((a, b) => a[0] - b[0]);
    return open(pts);
  }).join("") }, g);

  // back of the frame, then the tank, the bell, and the front of the frame
  cols.filter(([x, y]) => x + y <= 0).sort((a, b) => a[0] + a[1] - b[0] - b[1]).forEach(column);
  arcs(true);
  put(solid(g), prism(P, front, disc(RT), disc(RT - 2), 0, ZW));
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(RT - 2.4), ZW)) }, g);
  const bell = solid(g), cup = mk("path", { class: "nf lo" }, bell.g);
  const fcols = cols.filter(([x, y]) => x + y > 0).sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  const fg = mk("g", {}, g);
  fcols.forEach((c) => put(solid(fg), prism(P, front, disc(2, 12, c[0], c[1]), disc(1.2, 12, c[0], c[1]), 0, ZF)));
  mk("path", { class: "nf", d: [60, ZF].map((z) => {
    const c = P(0, 0, z), pts = ringAt(P, disc(RF, 72), z).filter((q) => q[1] >= c[1]).sort((a, b) => a[0] - b[0]);
    return open(pts);
  }).join("") }, fg);

  const lift = spring(REST);
  let last = NaN;
  function draw() {
    const l = clamp(lift.x, 0, 62);
    if (Math.abs(l - last) < 0.02) return;
    last = l;
    const top = ZW + BH + l, pts = ringAt(P, disc(RB, 40), ZW + 0.5).concat(ringAt(P, disc(RB, 40), top));
    for (let i = 1; i <= 5; i++) { const t = (i / 5) * (Math.PI / 2); pts.push(...ringAt(P, disc(RB * Math.cos(t), 32), top + DOME * Math.sin(t))); }
    bell.sil.setAttribute("d", poly(hull(pts)));
    bell.cr.setAttribute("d", open(ringAt(P, run(disc(RB - 1.4, 48), front), top)));
    // the bell's lift rings: one band per section above the water
    cup.setAttribute("d", l > 12 ? open(ringAt(P, run(disc(RB, 48), front), ZW + l * 0.5)) : "");
  }
  draw();
  bell.sil.classList.add("hi");

  const B = register(stage, (dt) => { const m = stepS(lift, dt); draw(); return m; });
  bag.add(B.unregister);

  const mid = P(0, 0, 56);
  function aim(pt) {
    let f = -1;
    if (pt) {
      const d = Math.hypot(pt[0] - mid[0], (pt[1] - mid[1]) * 0.9);
      if (d < 170) f = 1 - clamp((d - 24) / 130, 0, 0.9);
    }
    lift.t = f < 0 ? REST : 4 + (H - 4) * f;
    read.textContent = f < 0 ? "rest" : Math.round((ZW + BH + lift.t + DOME) / 2) + " m";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { H = v; }, destroy: bag.dispose };
}

hairline({
  name: "gasholder",
  means: "A gas holder in its guide frame: as the pointer nears it, the domed bell lifts out of the water tank toward it.",
  rules: [3, 5, 6, 8],
  range: [30, 52, 62],
  tour: [[86, 251], [200, 145], [226, 90], null],
  mount,
});

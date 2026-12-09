/**
 * Ring sizer: a tapered steel mandrel held level in a post on a wooden base,
 * scored with a size ring every few units. A ring sits on the taper. The
 * pointer says where along the mandrel: the ring slides there on a spring and
 * stops at the nearest size score. At rest the ring sits mid-way, bright.
 * The slider is how stiffly the ring follows.
 *
 * The pattern: a continuous aim along one axis; the hit is on a fixed plane
 * through the mandrel's axis, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -60, X1 = 64, R0 = 9, R1 = 3.4, ZA = 30, HW = 2.5, SIZES = "HJLNPRTVX", REST = 4;
const rad = (x) => R0 + ((R1 - R0) * (x - X0)) / (X1 - X0);
const tick = (k) => X1 - 8 - k * 13;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-76, -16, 0], [76, 16, 0], [76, -16, 0], [-76, 16, 0], [-74, 0, 40], [X1, 0, ZA + R1]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const ring = (x, r, a0 = 0, a1 = 2 * Math.PI, n = 28) =>
    Array.from({ length: n + 1 }, (_, i) => { const t = a0 + ((a1 - a0) * i) / n; return P(x, r * Math.cos(t), ZA + r * Math.sin(t)); });

  // the base and the post that holds the thick end
  const [br, bi] = rings(-76, -16, 76, 16, 6, 1.8);
  put(solid(g), prism(P, front, br, bi, 0, 5));
  const [pr, pi] = rings(-74, -10, -60, 10, 3, 1.4);
  put(solid(g), prism(P, front, pr, pi, 5, 40));

  const back = mk("path", { class: "sil" }, g), backTicks = mk("path", { class: "nf lo" }, g);
  const band = mk("path", { class: "sil hi" }, g), hole = mk("path", { class: "lo" }, g);
  const fore = mk("path", { class: "sil" }, g), foreTicks = mk("path", { class: "nf lo" }, g), tip = mk("path", { class: "nf lo" }, g);
  tip.setAttribute("d", poly(ring(X1, R1)));

  const piece = (xa, xb) => poly(hull(ring(xa, rad(xa)).concat(ring(xb, rad(xb)))));
  const scores = (keep) => SIZES.split("").map((_, k) => tick(k)).filter(keep).map((x) => open(ring(x, rad(x) + 0.05, -0.2, Math.PI + 0.2, 14))).join("");
  const xr = spring(tick(REST), { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const x = Math.round(xr.x * 100) / 100;
    if (x === last) return;
    last = x;
    const r = rad(x);
    back.setAttribute("d", piece(X0, x - HW));
    backTicks.setAttribute("d", scores((t) => t < x - HW - 0.5));
    band.setAttribute("d", poly(hull(ring(x - HW, r + 2.2).concat(ring(x + HW, r + 2.2)))));
    hole.setAttribute("d", poly(ring(x + HW, r + 0.4)));
    fore.setAttribute("d", piece(x + HW, X1));
    foreTicks.setAttribute("d", scores((t) => t > x + HW + 0.5));
  }

  const B = register(stage, (dt) => { const m = stepS(xr, dt); draw(); return m; });
  bag.add(B.unregister);

  let act = -2;
  function setActive(k) {
    if (k === act) return;
    act = k;
    xr.t = tick(k < 0 ? REST : k);
    read.textContent = k < 0 ? "rest" : "size " + SIZES[k];
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, ZA);
      if (Math.abs(y) > 24 || x < X0 - 16 || x > X1 + 12) return setActive(-1);
      const k = clamp(Math.round((X1 - 8 - x) / 13), 0, SIZES.length - 1);
      setActive(k);
    },
    leave: () => setActive(-1),
  }));
  setActive(-1);
  draw();
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { xr.k = 100 * v; xr.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "ringsizer",
  means: "A tapered ring mandrel on a stand: the ring slides along the taper to where the pointer is and stops at its size.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 105], [256, 158], [285, 175], null],
  mount,
});

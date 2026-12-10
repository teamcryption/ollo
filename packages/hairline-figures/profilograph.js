/**
 * Profilograph: a long straight-edge beam on two end wheels over a strip of
 * pavement, with a recording wheel hung under its middle on a rod. The
 * pointer picks a place along the beam: the recording wheel rolls there and
 * rises and falls over the bumps under it, its rod sliding through the beam.
 * At rest it sits on the tallest bump, bright. The slider is how quickly it
 * follows.
 *
 * The pattern: a continuous position (spotlights' spring, on one axis); the
 * hit is on a fixed plane through the figure's middle.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 92, BZ = 34, EW = 9, RR = 6, REST = 30, SPAN = 60;
const g1 = (x, m, s) => Math.exp(-(((x - m) / s) ** 2));
const bump = (x) => 6 * g1(x, 30, 9) + 3.5 * g1(x, -36, 8) + 1.8 * g1(x, -2, 6);

function cyl(P, c, d, a0, a1, r, b, n = 28) {
  const w = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [d[1] * w[2] - d[2] * w[1], d[2] * w[0] - d[0] * w[2], d[0] * w[1] - d[1] * w[0]];
  const un = Math.hypot(...u); u = u.map((q) => q / un);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  const ring = (o, rr) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + d[j] * o + rr * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
  return { sil: poly(hull(ring(a0, r).concat(ring(a1, r)))), crease: poly(ring(a1, r - b)) };
}
function cap(P, a, b, r) {
  const pts = [];
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r;
    for (const q of [a, b]) pts.push(P(q[0] + c, q[1] + s, q[2]), P(q[0] + c, q[1], q[2] + s), P(q[0], q[1] + c, q[2] + s));
  }
  return poly(hull(pts));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[-L - 6, -18, -6], [L + 6, 18, -6], [L + 6, -18, -6], [-L - 6, 18, -6], [-L, 0, BZ + 5], [L, 0, BZ + 5]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [sr, si] = rings(-L - 6, -18, L + 6, 18, 5, 2);
  put(solid(g), prism(P, front, sr, si, -6, 0));
  const prof = [];
  for (let x = -L; x <= L; x += 3) prof.push(P(x, 0, bump(x)));
  mk("path", { d: open(prof), class: "nf lo" }, g);
  // the far end wheel, the recording wheel, the near end wheel, then the beam over them
  const endWheel = (x) => {
    mk("path", { d: cap(P, [x, 0, BZ], [x, 0, EW], 1.4), class: "sil" }, g);
    put(solid(g), cyl(P, [x, 0, EW], [0, 1, 0], -3, 3, EW, 1.2));
  };
  endWheel(-L + 10);
  const rod = mk("path", { class: "sil" }, g), wheel = solid(g);
  wheel.sil.classList.add("hi");
  endWheel(L - 10);
  const [br, bi] = rings(-L, -3, L, 3, 2, 0.8);
  put(solid(g), prism(P, front, br, bi, BZ, BZ + 5));
  const sleeve = mk("path", { class: "sil" }, g);

  const sp = { k: 100 * value, c: 18 * Math.sqrt(value) };
  const wx = spring(REST, sp);
  let last = NaN, over = null;
  function draw() {
    const x = Math.round(wx.x * 100) / 100;
    if (x === last) return;
    last = x;
    const cz = RR + bump(x);
    rod.setAttribute("d", cap(P, [x, 0, BZ + 9], [x, 0, cz], 1));
    put(wheel, cyl(P, [x, 0, cz], [0, 1, 0], -2.2, 2.2, RR, 1));
    sleeve.setAttribute("d", cap(P, [x, 0, BZ + 4], [x, 0, BZ + 7], 3));
  }
  const B = register(stage, (dt) => { const m = stepS(wx, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    wx.t = over ?? REST;
    read.textContent = over == null ? "rest" : `${(bump(over) * 1.5).toFixed(1)} mm`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], BZ / 2);
      over = Math.abs(y) < 40 && Math.abs(x) < L + 10 ? clamp(x, -SPAN, SPAN) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { wx.k = 100 * v; wx.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "profilograph",
  means: "A straight-edge beam on end wheels: its recording wheel rolls to the pointer and rises and falls over the bumps below.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[153, 146], [239, 185], [194, 166], null],
  mount,
});

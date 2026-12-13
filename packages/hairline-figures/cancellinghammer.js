/**
 * Cancelling hammer: a post-office desk canceller, a heavy base with a strike
 * pad, a hinge bracket at the back, and a lever arm carrying a round die head
 * with a grip beyond it. The pointer is where the stamp should fall: the
 * nearer it comes to the pad, the lower the head swings, on a spring. At rest
 * the head is held up, bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous angle on a spring; the hit is the ground plane.
 */
const {
  Cam, fit, facing, hull, poly, prism, proj, rings, seg, unproj, clamp, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = [-40, 0, 16], ARM = 56, HEADR = 11, DROP = 16, PAD = [16, 0], REST = 32;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-54, -24, -6], [46, 24, -6], [-54, 24, 0], [46, -24, 0], [-40, 0, 66], [30, 0, 60]], 200, 170);
  const P = proj(C), front = facing(C);
  const disc = (c, d, r, n = 28) => {
    d = nrm(d); const u = nrm(cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), v = cross(d, u);
    return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
  };
  const tube = (a, b, r, rb = r) => poly(hull(disc(a, sub(b, a), r).concat(disc(b, sub(b, a), rb))));
  const g = mk("g", {}, svg);
  // base, strike pad, far cheek of the bracket
  const [br, bi] = rings(-54, -24, 46, 24, 10, 2);
  put(solid(g), prism(P, front, br, bi, -6, 0));
  const [pr, pi] = rings(PAD[0] - 13, -12, PAD[0] + 13, 12, 4, 1.4);
  put(solid(g), prism(P, front, pr, pi, 0, 1.6));
  const [c1, c1i] = rings(-46, -9, -34, -5, 2, 0.8);
  put(solid(g), prism(P, front, c1, c1i, 0, 20));
  const arm = mk("path", { class: "sil" }, g);
  const head = mk("path", { class: "sil hi" }, g);
  const cap = mk("path", { class: "lo" }, g);
  const grip = mk("path", { class: "sil" }, g);
  const [c2, c2i] = rings(-46, 5, -34, 9, 2, 0.8);
  put(solid(g), prism(P, front, c2, c2i, 0, 20));
  const axle = mk("path", { class: "sil" }, g);
  axle.setAttribute("d", seg(P(H[0], -10, H[2]), P(H[0], 11, H[2])));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  const L = (a, x, z) => [H[0] + x * Math.cos(a) - z * Math.sin(a), 0, H[2] + x * Math.sin(a) + z * Math.cos(a)];
  function draw() {
    if (Math.abs(sp.x - drawn) < 0.01) return;
    drawn = sp.x;
    const a = rad(sp.x);
    arm.setAttribute("d", tube(L(a, 0, 0), L(a, ARM, 0), 3));
    const top = L(a, ARM, 6), bot = L(a, ARM, -DROP);
    head.setAttribute("d", tube(top, bot, HEADR));
    cap.setAttribute("d", poly(disc(top, sub(top, bot), HEADR - 2)));
    grip.setAttribute("d", tube(L(a, ARM + HEADR, 0), L(a, ARM + 34, 0), 3.4, 4.6));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    sp.t = t;
    read.textContent = t === REST ? "rest" : `${Math.round(t)}°`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x - PAD[0], y - PAD[1]);
      if (d > 110) return aim(REST);
      aim(Math.round(2 + 40 * clamp((d - 10) / 90, 0, 1)));
    },
    leave: () => aim(REST),
  }));
  bag.add(() => svg.replaceChildren());
  aim(REST);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "cancellinghammer",
  means: "A desk cancelling hammer: the die head swings down toward the strike pad as the pointer nears it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[234, 229], [200, 200], [244, 279], null],
  mount,
});

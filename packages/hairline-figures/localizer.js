/**
 * Localizer: the antenna array past the end of a runway, a row of masts on a
 * long footing, and the beam lobe it lays out along the centreline. The
 * pointer is where the beam should lean: the lobe sweeps left or right of the
 * dashed centreline on a spring, clamped to ±24°. At rest it leans a few
 * degrees off centre, bright. The slider is how quickly the lobe follows.
 *
 * The pattern: a continuous aim on one angle; the hit is on the ground plane.
 */
const {
  Cam, clamp, fit, facing, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 9, HALF = 36, L = 96, W = 22, MAX = 24, REST = 7;

function lobePts(deg) {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), pts = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    pts.push([8 + t * L, W * Math.pow(Math.sin(Math.PI * t), 0.7) * (1 - 0.4 * t)]);
  }
  for (let i = 23; i >= 1; i--) pts.push([pts[i][0], -pts[i][1]]);
  return pts.map(([u, v]) => [u * c - v * s, u * s + v * c, 0.2]);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-5, -HALF - 5, 0], [5, HALF + 5, 0], [0, -HALF, 18], [0, HALF, 18], ...lobePts(MAX), ...lobePts(-MAX)], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  mk("path", { class: "dash", d: seg(P(6, 0, 0), P(118, 0, 0)) }, g);
  const lobe = mk("path", { class: "hi" }, g);
  const inner = mk("path", { class: "lo nf" }, g);
  const [br, bi] = rings(-5, -HALF - 5, 5, HALF + 5, 2.5, 1.2);
  put(solid(g), prism(P, front, br, bi, 0, 3.5));
  for (let i = 0; i < N; i++) {
    const y = -HALF + (i * 2 * HALF) / (N - 1), [mr, mi] = rings(-1.5, y - 1.5, 1.5, y + 1.5, 0.8, 0.5);
    put(solid(g), prism(P, front, mr, mi, 3.5, 13 + (i % 2) * 5));
  }
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-3) return;
    drawn = sp.x;
    lobe.setAttribute("d", poly(lobePts(sp.x).map((q) => P(...q))));
    inner.setAttribute("d", poly(lobePts(sp.x).map(([x, y]) => P(x * 0.55 + 3, y * 0.45, 0.2))));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(deg) {
    sp.t = deg == null ? REST : deg;
    read.textContent = deg == null ? "rest" : (deg > 0 ? "+" : "") + Math.round(deg) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (x < -12 || Math.hypot(x, y) > 135) return aim(null);
      aim(clamp((Math.atan2(y, Math.max(x, 1)) * 180) / Math.PI, -MAX, MAX));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "localizer",
  means: "A localizer antenna array: the beam lobe sweeps left or right of the runway centreline toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[184, 219], [290, 180], [165, 240], null],
  mount,
});

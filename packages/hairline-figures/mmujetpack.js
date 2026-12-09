/**
 * Manoeuvring unit: an astronaut's jet backpack, a tall rounded pack with
 * thruster pods on its top corners and a control arm hinged on each side,
 * a hand grip at its end. The pointer coming near the pack folds both arms
 * forward on a spring, as for a pilot strapping in; far off they drop back.
 * At rest the arms hang half down, the near arm bright. The slider is how
 * quickly the arms follow.
 *
 * The pattern: a continuous value on a spring (terrain), from the pointer's
 * distance on a fixed plane at the hinges' height.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, poly, prism, proj, rad, rings, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 20, D = 9, H = 50, PZ = 27, PX = 4, LA = 22, LO = 22, HI = 95, REST = 34;
const V = [0.61, 0.61, 0.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.35);
  fit(C, [[-D, -W - 6, 0], [D, W + 6, 0], [D + LA + 6, -W, PZ], [D + LA + 6, W, PZ], [-D, -W, H + 4], [D, W, H + 4], [PX, W + 4, PZ - LA - 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  /** A round rod from a to b, radius r: its hull, and the end facing us as the crease. */
  function rod(sol, a, b, r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d), e = d.map((x) => x / n);
    let u = Math.abs(e[2]) > 0.95 ? [1, 0, 0] : [e[1], -e[0], 0];
    const un = Math.hypot(...u); u = u.map((x) => x / un);
    const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
    const ring = (c) => Array.from({ length: 24 }, (_, i) => {
      const t = (i / 24) * Math.PI * 2;
      return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])));
    });
    const ra = ring(a), rb = ring(b), toward = e[0] * V[0] + e[1] * V[1] + e[2] * V[2] > 0;
    sol.sil.setAttribute("d", poly(hull(ra.concat(rb))));
    sol.cr.setAttribute("d", poly(toward ? rb : ra));
  }
  const side = (s) => {
    const hub = solid(g), arm = solid(g), grip = solid(g);
    [hub, arm, grip].forEach((p) => p.cr.classList.add("nf"));
    rod(hub, [PX, s * W, PZ], [PX, s * (W + 3.5), PZ], 3.6);
    return { s, arm, grip };
  };

  // far arm, the pack and its pods, then the near arm
  const far = side(-1);
  const [or, ir] = rings(-D, -W, D, W, 6, 1.4);
  put(solid(g), prism(P, front, or, ir, 0, H));
  for (const s of [-1, 1]) {
    const [a, b] = rings(-D + 1, s < 0 ? -W + 1 : W - 8, D - 4, s < 0 ? -W + 8 : W - 1, 2.5, 0.8);
    put(solid(g), prism(P, front, a, b, H, H + 4));
  }
  const [la, lb] = rings(D - 0.4, -10, D + 1.6, 10, 1, 0.4);
  put(solid(g), prism(P, front, la, lb, 10, 20));
  const near = side(1);
  near.arm.sil.classList.add("hi");
  near.grip.sil.classList.add("hi");

  const fold = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const a = Math.round(fold.x * 20) / 20;
    if (a === last) return;
    last = a;
    const sa = Math.sin(rad(a)), ca = Math.cos(rad(a));
    for (const sd of [far, near]) {
      const y = sd.s * (W + 4), p0 = [PX, y, PZ], p1 = [PX + LA * sa, y, PZ - LA * ca];
      rod(sd.arm, p0, p1, 1.8);
      rod(sd.grip, p1, [p1[0] + 7 * ca, y, p1[2] + 7 * sa], 2.8);
    }
  }
  const B = register(stage, (dt) => { const m = stepS(fold, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on the fixed plane through the hinges, by its distance from the pack
  function aim(p) {
    let d = Infinity;
    if (p) { const [x, y] = unproj(C, p[0], p[1], PZ); d = Math.hypot(x, y); }
    const on = d < 90, t = on ? lerp(HI, LO, clamp((d - 18) / 55, 0, 1)) : REST;
    fold.t = t;
    read.textContent = on ? Math.round(t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { fold.k = 100 * v; fold.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "mmujetpack",
  means: "An astronaut's manoeuvring unit: its hand-control arms fold forward as the pointer comes near the pack.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 260], [156, 200], [156, 162], null],
  mount,
});

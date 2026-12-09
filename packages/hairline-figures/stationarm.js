/**
 * Station arm: a space station's robotic arm on its deck plate, a shoulder
 * on a pedestal, the upper boom raised, an elbow joint and the lower boom
 * with its end effector. The pointer's height is where the arm should reach:
 * the elbow turns on a spring and lifts the lower boom toward it. At rest
 * the boom hangs a little below level, bright. The slider is how quickly the
 * elbow follows.
 *
 * The pattern: a continuous aim on a spring (spotlights), one joint; booms
 * are offset either side of the joints, so the paint order never changes.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, poly, prism, proj, rad, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const SH = [-36, 0, 15], L1 = 36, A1 = 52, L2 = 36, LO = -40, HI = 50, REST = -22, R = 3.2;
const V = [0.61, 0.61, 0.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.95);
  const E = [SH[0] + L1 * Math.cos(rad(A1)), 0, SH[2] + L1 * Math.sin(rad(A1))];
  const reach = (phi, L) => [E[0] + L * Math.cos(rad(phi)), 10, E[2] + L * Math.sin(rad(phi))];
  fit(C, [[-52, -22, -4], [14, 22, -4], [-52, 22, -4], [14, -22, -4], reach(HI, L2 + 8), reach(LO, L2 + 8), [E[0], 0, E[2] + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  /** A round rod from a to b, radius r: its hull, and the end facing us as the crease. */
  function rod(sol, a, b, r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d), e = d.map((x) => x / n);
    let u = Math.abs(e[2]) > 0.95 ? [1, 0, 0] : [e[1], -e[0], 0];
    const un = Math.hypot(...u); u = u.map((x) => x / un);
    const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
    const ring = (c) => Array.from({ length: 28 }, (_, i) => {
      const t = (i / 28) * Math.PI * 2;
      return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])));
    });
    const ra = ring(a), rb = ring(b), toward = e[0] * V[0] + e[1] * V[1] + e[2] * V[2] > 0;
    sol.sil.setAttribute("d", poly(hull(ra.concat(rb))));
    sol.cr.setAttribute("d", poly(toward ? rb : ra));
  }

  // the deck plate and the shoulder's pedestal
  const [dr, di] = rings(-52, -22, 14, 22, 6, 1.6);
  put(solid(g), prism(P, front, dr, di, -4, 0));
  const [pr, pi] = rings(SH[0] - 7, -7, SH[0] + 7, 7, 4, 1);
  put(solid(g), prism(P, front, pr, pi, 0, SH[2] - 4));
  // the upper boom (behind), the shoulder and elbow joints, then the lower boom (in front)
  const upper = solid(g), shoulder = solid(g), elbow = solid(g), lower = solid(g), eff = solid(g);
  [upper, shoulder, elbow, eff].forEach((s) => s.cr.classList.add("nf"));
  lower.cr.classList.add("nf");
  rod(upper, [SH[0], -3, SH[2]], [E[0], -3, E[2]], R);
  rod(shoulder, [SH[0], -8, SH[2]], [SH[0], 6, SH[2]], 5.5);
  rod(elbow, [E[0], -8, E[2]], [E[0], 6, E[2]], 5.5);
  lower.sil.classList.add("hi");

  const phi = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const p = Math.round(phi.x * 20) / 20;
    if (p === last) return;
    last = p;
    const a = [E[0], 9.5, E[2]], b = reach(p, L2), c = reach(p, L2 + 8);
    b[1] = c[1] = 9.5;
    rod(lower, a, b, R);
    rod(eff, b, c, 4.6);
  }
  const B = register(stage, (dt) => { const m = stepS(phi, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: the pointer's screen height against the elbow's fixed screen point
  const sE = P(...E);
  function aim(p) {
    const t = p ? clamp(lerp(LO, HI, clamp((sE[1] + 80 - p[1]) / 150, 0, 1)), LO, HI) : REST;
    phi.t = t;
    read.textContent = p ? Math.round(130 + t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { phi.k = 100 * v; phi.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "stationarm",
  means: "A space station's robotic arm: the elbow joint turns and lifts the lower boom toward the pointer's height.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[226, 190], [226, 120], [230, 60], null],
  mount,
});

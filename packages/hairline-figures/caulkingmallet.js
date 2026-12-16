/**
 * Caulking mallet: a shipwright's mallet, its long round head on a short
 * handle, raised over a caulking iron set in the seam between two deck planks.
 * The pointer's height is the swing: up the stage the mallet rises, down it
 * comes onto the iron's head. At rest it is lifted partway, the iron bright.
 * The slider is how high the swing can go.
 *
 * The pattern: one continuous angle on a spring, read from the pointer's
 * screen height against fixed rest points, never the moving head.
 */
const {
  Cam, circ, clamp, fit, facing, poly, prism, proj, rad, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const O = [-52, 0, 47], L = 52, HL2 = 17, HR = 7, ZD = 8, ZI = 32, REST = 34, MAX = 72, V = [0.612, 0.612, 0.5];

function tube(P, a, b, sec, s) {
  const d = b.map((x, i) => x - a[i]), n = Math.hypot(...d), w = d.map((x) => x / n);
  const ref = Math.abs(w[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [w[1] * ref[2] - w[2] * ref[1], w[2] * ref[0] - w[0] * ref[2], w[0] * ref[1] - w[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
  const ring = (o) => sec.map((q) => P(...[0, 1, 2].map((j) => o[j] + q.u * u[j] + q.v * v[j])));
  const A = ring(a), Bq = ring(b);
  s.sil.setAttribute("d", poly(hullOf(A.concat(Bq))));
  s.cr.setAttribute("d", poly(w[0] * V[0] + w[1] * V[1] + w[2] * V[2] > 0 ? Bq : A));
}
const hullOf = (pts) => HL.hull(pts);

function pose(t) {
  const d = [Math.cos(rad(t)), 0, Math.sin(rad(t))], e = [-d[2], 0, d[0]];
  const c = O.map((o, j) => o + L * d[j]);
  return { d, e, c, lo: c.map((x, j) => x - HL2 * e[j]), hi: c.map((x, j) => x + HL2 * e[j]) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = MAX * value;
  const C = Cam(45, 0.5, 2.0);
  const top = pose(MAX);
  fit(C, [[-62, -30, 0], [40, 30, 0], [40, -30, 0], [-62, 30, 0], top.hi, top.c, pose(0).hi, O], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // two deck planks either side of the seam
  for (const [y0, y1] of [[-30, -1], [1, 30]]) {
    const [pr, pi] = rings(-62, y0, 40, y1, 3, 1.2);
    put(solid(g), prism(P, front, pr, pi, 0, ZD));
  }
  mk("path", { d: seg(P(-60, 0, ZD - 0.5), P(38, 0, ZD - 0.5)), class: "nf lo" }, g);
  // the iron: a flat blade in the seam, a round head to take the blow
  const [ir, ii] = rings(-1.2, -7, 1.2, 7, 1, 0.5);
  put(solid(g), prism(P, front, ir, ii, ZD, ZI - 7));
  const iron = solid(g);
  put(iron, prism(P, front, circ(4, 24), circ(3, 24), ZI - 7, ZI));
  const handle = solid(g), head = solid(g);
  const ang = spring(REST);
  const y0 = P(...pose(0).c)[1], y1 = P(...pose(MAX).c)[1];
  let over = false, lastA = NaN, lastP = null;

  function draw() {
    if (Math.abs(ang.x - lastA) < 0.01) return;
    lastA = ang.x;
    const p = pose(ang.x);
    tube(P, O, p.c, circ(2.6, 16), handle);
    tube(P, p.lo, p.hi, circ(HR, 28), head);
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(p) {
    over = !!p; lastP = p;
    ang.t = p ? clamp(((y0 - p[1]) / (y0 - y1)) * MAX, 0, max) : Math.min(REST, max);
    iron.sil.classList.toggle("hi", !over || ang.t < 4);
    head.sil.classList.toggle("hi", over && ang.t >= 4);
    read.textContent = over ? Math.round(ang.t) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => retarget(p), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  draw();
  return {
    set: (v) => { max = MAX * v; retarget(lastP); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "caulkingmallet",
  means: "A caulking mallet over an iron in a deck seam: the pointer's height swings the long head up, or down onto the iron.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1],
  tour: [[200, 100], [216, 196], [200, 150], null],
  mount,
});

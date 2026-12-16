/**
 * Polo practice horse: a wooden barrel horse on four splayed legs and a
 * plank, with a neck, a head, a tail and a saddle. A polo mallet hangs from
 * the rider's hand beside the saddle. The pointer, along the horse, is where
 * the ball is: the mallet swings in its arc toward it on a spring. At rest
 * it leans back against the saddle, its head bright.
 *
 * The pattern: one continuous angle on a spring; the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = [4, 18, 66], LEN = 58, REST = 24, MAX = 62;

function frame(a, b) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), w = d.map((x) => x / l);
  let u = Math.abs(w[2]) > 0.95 ? [1, 0, 0] : [-w[1], w[0], 0]; const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
  return { u, v };
}
/** The hull of circles [centre, radius] stacked along one axis: barrels, cones, sticks. */
function body(P, a, b, stops, n = 16) {
  const { u, v } = frame(a, b), pts = [];
  for (const [t, r] of stops) {
    const c = [0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * t);
    for (let i = 0; i < n; i++) { const s = (i / n) * Math.PI * 2; pts.push(P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(s) * u[j] + Math.sin(s) * v[j])))); }
  }
  return poly(hull(pts));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  const reachPts = [-MAX, MAX].map((d) => [H[0] + LEN * Math.sin(rad(d)), H[1], H[2] - LEN * Math.cos(rad(d))]);
  fit(C, [[-44, -16, 0], [46, 16, 0], [46, -16, 0], [-44, 16, 0], [-52, 0, 76], [40, 0, 46], [4, 18, 74], [4, 22, 0], ...reachPts], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const path = (d, cls = "sil") => mk("path", { d, class: cls }, g);
  const [br, bi] = rings(-42, -15, 44, 15, 5, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 4));
  const leg = (x, y) => path(body(P, [x * 1.1, y * 1.9, 4], [x, y, 32], [[0, 2.4], [1, 3]], 12));
  leg(-26, -6); leg(26, -6);
  path(body(P, [34, 0, 44], [42, 0, 22], [[0, 2.4], [0.7, 2], [1, 0.8]], 12));
  path(body(P, [-34, 0, 38], [32, 0, 38], [[0, 6], [0.08, 10], [0.92, 10], [1, 6]], 24));
  leg(-26, 6); leg(26, 6);
  path(body(P, [-24, 0, 42], [-38, 0, 64], [[0, 7], [1, 5]], 16));
  path(body(P, [-36, 0, 66], [-52, 0, 58], [[0, 5.5], [0.8, 4.2], [1, 3]], 16));
  path(body(P, [-35, -2, 70], [-34, -2, 76], [[0, 1.6], [1, 0.5]], 8));
  path(body(P, [-35, 2, 70], [-34, 2, 76], [[0, 1.6], [1, 0.5]], 8));
  const [sr, si] = rings(-8, -11, 12, 11, 7, 1.6);
  put(solid(g), prism(P, front, sr, si, 46, 49));
  path(body(P, [-9, 0, 48], [-9, 0, 53], [[0, 3], [1, 2.2]], 12));
  const shaft = mk("path", { class: "sil" }, g), grip = mk("path", { class: "sil" }, g), head = mk("path", { class: "sil hi" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const a = Math.round(sp.x * 100) / 100;
    if (a === last) return;
    last = a;
    const s = Math.sin(rad(a)), c = Math.cos(rad(a));
    const end = [H[0] + LEN * s, H[1], H[2] - LEN * c], d = [c, 0, s];
    shaft.setAttribute("d", body(P, H, end, [[0, 1.1], [1, 0.8]], 10));
    grip.setAttribute("d", body(P, [H[0] - 3 * s, H[1], H[2] + 3 * c], [H[0] + 9 * s, H[1], H[2] - 9 * c], [[0, 1.8], [1, 1.6]], 10));
    head.setAttribute("d", body(P, end.map((x, j) => x - d[j] * 7), end.map((x, j) => x + d[j] * 7), [[0, 1.6], [0.12, 2.4], [0.88, 2.4], [1, 1.6]], 14));
  }
  draw();
  const R = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(R.unregister);

  function aim(t, over) {
    sp.t = t;
    read.textContent = over ? `${Math.round(t)}°` : "rest";
    R.wake();
  }
  aim(REST, false);
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (x < -90 || x > 90 || y < -40 || y > 90) return aim(REST, false);
      aim(clamp((Math.atan2(x - H[0], 40) * 180) / Math.PI, -MAX, MAX), true);
    },
    leave: () => aim(REST, false),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "polowhicker",
  means: "A wooden polo practice horse: the mallet beside the saddle swings in its arc toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[221, 234], [81, 202], [268, 295], null],
  mount,
});

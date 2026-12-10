/**
 * Makiwara: a free-standing striking post, a tapered board set in a footing
 * block on a base plate, with a wrapped striking pad near its top. The post
 * gives at its foot: it tilts toward the pointer, further the further the
 * pointer is from the foot, clamped to 14°, on a spring. At rest it leans a
 * little back, the pad bright. The slider is how far the post may give.
 *
 * The pattern: a continuous lean (spotlights' spring, on a tilt); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rad, rings, rrect, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZP = 14, ZT = 112, PAD0 = 78, PAD1 = 100, REST = [-3, -2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxTilt = value;
  const C = Cam(45, 0.5, 2.0);
  const reach = ZT * Math.sin(rad(16));
  fit(C, [[-36, -26, 0], [36, 26, 0], [36, -26, 0], [-36, 26, 0], [-reach, 0, ZT], [reach, 0, ZT], [0, -reach, ZT], [0, reach, ZT]], 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  let a, b;
  [a, b] = rings(-36, -26, 36, 26, 8, 2);
  put(solid(g), prism(P, front, a, b, 0, 5));
  [a, b] = rings(-13, -13, 13, 13, 4, 1.4);
  put(solid(g), prism(P, front, a, b, 5, ZP));
  const post = solid(g), pad = solid(g);
  pad.sil.classList.add("hi");
  const tx = spring(REST[0]), ty = spring(REST[1]);

  // a point of the post, tilted by (ax, ay) degrees about its foot at (0, 0, ZP)
  function tilt(x, y, z, ax, ay) {
    const h = z - ZP, sx = Math.sin(rad(ax)), cx = Math.cos(rad(ax)), sy = Math.sin(rad(ay)), cy = Math.cos(rad(ay));
    const x1 = x * cx + h * sx, h1 = -x * sx + h * cx;
    const y2 = y * cy + h1 * sy, h2 = -y * sy + h1 * cy;
    return P(x1, y2, ZP + h2);
  }
  const ringPts = (ring, z, ax, ay) => ring.map((q) => tilt(q.u, q.v, z, ax, ay));
  let lastKey = "";
  function draw(ax, ay) {
    const key = ax.toFixed(2) + "," + ay.toFixed(2);
    if (key === lastKey) return;
    lastKey = key;
    const foot = rrect(-6, -8, 6, 8, 2, 4), top = rrect(-3, -7, 3, 7, 1.6, 4), inner = rrect(-2, -6, 2, 6, 1, 4);
    post.sil.setAttribute("d", poly(hull(ringPts(foot, ZP, ax, ay).concat(ringPts(top, ZT, ax, ay)))));
    post.cr.setAttribute("d", open(ringPts(run(inner, front), ZT, ax, ay)));
    const p0 = rrect(-5.6, -9.5, 5.6, 9.5, 3, 4), p1 = rrect(-4.6, -9.5, 4.6, 9.5, 3, 4), pi = rrect(-3.6, -8.5, 3.6, 8.5, 2, 4);
    pad.sil.setAttribute("d", poly(hull(ringPts(p0, PAD0, ax, ay).concat(ringPts(p1, PAD1, ax, ay)))));
    pad.cr.setAttribute("d", open(ringPts(run(pi, front), PAD1, ax, ay)) + open(ringPts(run(p0, front), (PAD0 + PAD1) / 2, ax, ay)));
  }

  const B = register(stage, (dt) => { const m = stepS(tx, dt), n = stepS(ty, dt); draw(tx.x, ty.x); return m || n; });
  bag.add(B.unregister);
  draw(tx.x, ty.x);

  function move([sx, sy]) {
    const [wx, wy] = unproj(C, sx, sy, 0), d = Math.hypot(wx, wy);
    if (d > 170) return leave();
    const deg = clamp(d / 6, 0, maxTilt);
    tx.t = d ? (wx / d) * deg : 0;
    ty.t = d ? (wy / d) * deg : 0;
    read.textContent = Math.round(deg) + "°";
    B.wake();
  }
  function leave() { tx.t = REST[0]; ty.t = REST[1]; read.textContent = "rest"; B.wake(); }
  read.textContent = "rest";
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxTilt = v; }, destroy: bag.dispose };
}

hairline({
  name: "makiwara",
  means: "A makiwara striking post: it tilts at its foot toward the pointer, further the further away, clamped at its limit.",
  rules: [1, 3, 5, 8],
  range: [4, 14, 16],
  tour: [[299, 295], [200, 175], [260, 240], null],
  mount,
});

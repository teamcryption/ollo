/**
 * Camera jib: a crane arm balanced on a tripod head, a counterweight block on
 * its back end and a camera with its lens on the front. The pointer is where
 * the shot should be: the arm swings up or down about its pivot until the
 * camera points at it, on a spring. At rest the arm is tilted a little up and
 * the lens is bright. The slider is how far the arm may swing.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit is
 * the pointer on the arm's own vertical plane, which never moves.
 */
const {
  Cam, clamp, fillet, fit, hull, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PZ = 54, HUB = 38, FOOT = 30, REST = 12;
const ARM = [-40, 70, -2, 2, 2], CW = [-48, -28, -8, 7, 7], CAM = [44, 66, 2, 15, 6];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 2.25);
  const tip = (a) => [80 * Math.cos(a), 0, PZ + 80 * Math.sin(a)], back = (a) => [-50 * Math.cos(a), 0, PZ - 50 * Math.sin(a)];
  const A = (35 * Math.PI) / 180;
  fit(C, [[-FOOT, -FOOT, 0], [FOOT, FOOT, 0], [FOOT, -FOOT, 0], [-FOOT, FOOT, 0], tip(A), tip(-A), back(A), back(-A)], 200, 168);
  const P = proj(C);
  const g = mk("g", {}, svg);

  /** A tube between two world points, as the hull of its two end rings. */
  function ring(c, d, r, n = 20) {
    let u = [d[1], -d[0], 0];
    const un = Math.hypot(...u);
    u = un < 1e-6 ? [1, 0, 0] : u.map((x) => x / un);
    const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
    return Array.from({ length: n }, (_, i) => {
      const t = (i / n) * Math.PI * 2, q = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
      return P(q(0), q(1), q(2));
    });
  }
  function tube(a, b, r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d);
    const dn = d.map((x) => x / n);
    return poly(hull(ring(a, dn, r).concat(ring(b, dn, r))));
  }

  // the tripod: three legs from the hub, far legs first, then the head and its post
  const feet = [210, 330, 90].map((deg) => [FOOT * Math.cos((deg * Math.PI) / 180), FOOT * Math.sin((deg * Math.PI) / 180), 0]);
  for (const f of feet) mk("path", { class: "sil", d: tube([f[0] * 0.12, f[1] * 0.12, HUB], f, 1.4) }, g);
  const [hr, hi] = rings(-6, -6, 6, 6, 4, 1.2);
  put(solid(g), prism(P, (q) => q.nu + q.nv > -0.2, hr, hi, HUB - 4, HUB + 6));
  mk("path", { class: "sil", d: tube([0, 0, HUB + 5], [0, 0, PZ], 2.4) }, g);

  // the moving parts: arm, counterweight, pivot pin, camera, lens
  const mkSlab = () => ({ sil: mk("path", { class: "sil" }, g), cr: mk("path", { class: "nf lo" }, g) });
  const arm = mkSlab(), cw = mkSlab();
  const pin = mk("path", { class: "sil" }, g);
  const cam = mkSlab(), lens = mk("path", { class: "sil" }, g), glass = mk("path", { class: "nf lo" }, g);

  function slab(s, [u0, u1, w0, w1, h], a, r) {
    const ca = Math.cos(a), sa = Math.sin(a);
    const at = (pts, y) => pts.map(([u, w]) => P(u * ca - w * sa, y, PZ + u * sa + w * ca));
    const rect = (b) => fillet([[u0 + b, w0 + b], [u1 - b, w0 + b], [u1 - b, w1 - b], [u0 + b, w1 - b]], [r - b, r - b, r - b, r - b], 4);
    const outer = rect(0);
    s.sil.setAttribute("d", poly(hull(at(outer, -h).concat(at(outer, h)))));
    s.cr.setAttribute("d", poly(at(rect(Math.min(1, r * 0.5)), h)));
  }

  const ang = spring(REST);
  let last = NaN;
  function draw() {
    const deg = Math.round(ang.x * 100) / 100;
    if (deg === last) return;
    last = deg;
    const a = (deg * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
    const W = (u, w) => [u * ca - w * sa, 0, PZ + u * sa + w * ca];
    slab(arm, ARM, a, 1.8);
    slab(cw, CW, a, 3);
    pin.setAttribute("d", tube([0, -5, PZ], [0, 6, PZ], 3.2));
    slab(cam, CAM, a, 2.5);
    const l0 = W(CAM[1] - 1, 8.5), l1 = W(CAM[1] + 9, 8.5), d = [ca, 0, sa];
    lens.setAttribute("d", tube(l0, l1, 4.2));
    glass.setAttribute("d", poly(ring(l1, d, 3, 20)));
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on the arm's plane (y = 0), read as an aim from the pivot
  const o = P(0, 0, PZ), bx = P(1, 0, PZ), bz = P(0, 0, PZ + 1);
  function aim([sx, sy]) {
    const ax = bx[0] - o[0], ay = bx[1] - o[1], zx = bz[0] - o[0], zy = bz[1] - o[1];
    const dx = sx - o[0], dy = sy - o[1], det = ax * zy - ay * zx;
    const x = (dx * zy - dy * zx) / det, z = (ax * dy - ay * dx) / det;
    if (x < -60 || x > 110 || z < -PZ - 4 || z > 80) return null;
    return clamp((Math.atan2(z, Math.max(x, 14)) * 180) / Math.PI, -maxA, maxA);
  }

  let over = null;
  function retarget() {
    ang.t = over ?? REST;
    lens.classList.toggle("hi", over === null);
    cam.sil.classList.toggle("hi", over !== null);
    read.textContent = over === null ? "rest" : (over > 0 ? "+" : "") + Math.round(over) + "°";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => { over = aim(p); retarget(); }, leave: () => { over = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { maxA = v; if (over !== null) over = clamp(over, -v, v); retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "camerajib",
  means: "A camera jib on a tripod: the arm swings up or down about its pivot until the camera points where the pointer is.",
  rules: [1, 3, 5, 8],
  range: [10, 24, 35],
  tour: [[347, 131], [315, 180], [340, 270], null],
  mount,
});

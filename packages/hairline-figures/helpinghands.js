/**
 * Helping hands: a heavy cast base with a post, two wire arms each ending in
 * an alligator clip, the clips facing each other over the work, and a
 * magnifier on a jointed arm from the top of the post. The pointer near the
 * clips swings the magnifier down over them on its spring, the closer the
 * lower; far away it lifts. At rest the lens is half raised and the near
 * clip is bright. The slider is how low the arm may swing.
 *
 * The pattern: a continuous falloff with distance; the hit is on the fixed
 * plane of the clips' height.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = -26, PZ = 56, ARM = 26, LR = 11, CZ = 22, WX = 8, REST = 22, UP = 42, N = 24;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let low = value, over = null;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-36, -20, 0], [36, 20, 0], [36, -20, 0], [-36, 20, 0], [PX + 37 * Math.cos(rad(UP)), 0, PZ + 50 * Math.sin(rad(UP)) + LR], [14, 12, 20]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const nrm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // a circle of radius r round centre c, in the plane of e1 and e2
  const circle = (c, e1, e2, r) => {
    const out = [];
    for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, ca = Math.cos(a) * r, sa = Math.sin(a) * r; out.push(P(c[0] + ca * e1[0] + sa * e2[0], c[1] + ca * e1[1] + sa * e2[1], c[2] + ca * e1[2] + sa * e2[2])); }
    return out;
  };
  // a round rod from a to b, radii r0 and r1: the hull of its two end rings
  const tube = (el, a, b, r0, r1 = r0) => {
    const ax = nrm(sub(b, a)), e1 = nrm(cross(ax, Math.abs(ax[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), e2 = cross(ax, e1);
    el.sil.setAttribute("d", poly(hull(circle(a, e1, e2, r0).concat(circle(b, e1, e2, r1)))));
    return el;
  };

  // the base, the post, the two clip arms
  const [bo, bi] = rings(-36, -20, 36, 20, 7, 1.8);
  put(solid(g), prism(P, front, bo, bi, 0, 7));
  tube(solid(g), [PX, 0, 7], [PX, 0, PZ - 2], 1.8);
  tube(solid(g), [PX, 0, PZ - 3], [PX, 0, PZ + 3], 3.2);
  const clipA = solid(g), clipB = solid(g);
  tube(solid(g), [PX, 0, 30], [WX - 8, -14, CZ + 2], 1.1);
  tube(clipA, [WX - 8, -14, CZ + 2], [WX - 1, -6, CZ], 2.4, 1.2);
  tube(solid(g), [PX, 0, 30], [WX - 8, 14, CZ + 2], 1.1);
  tube(clipB, [WX - 8, 14, CZ + 2], [WX - 1, 6, CZ], 2.4, 1.2);
  // the magnifier: an arm from the joint and a lens with its rim
  const arm = solid(g), lens = solid(g);

  const sp = spring(REST);
  let drawn = NaN;
  function draw(th) {
    th = clamp(th, low, UP);
    if (th === drawn) return;
    drawn = th;
    const t = rad(th), u = [Math.cos(t), 0, Math.sin(t)], n = [-Math.sin(t), 0, Math.cos(t)], y = [0, 1, 0];
    const pv = [PX, 0, PZ];
    const at = (d, h = 0) => [pv[0] + d * u[0] + h * n[0], pv[1], pv[2] + d * u[2] + h * n[2]];
    tube(arm, pv, at(ARM), 1.3);
    const c0 = at(ARM + LR), c1 = at(ARM + LR, 1.8);
    lens.sil.setAttribute("d", poly(hull(circle(c0, u, y, LR).concat(circle(c1, u, y, LR)))));
    lens.cr.setAttribute("d", poly(circle(th > 35 ? c0 : c1, u, y, LR - 1.6)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function update() {
    const th = over === null ? REST : lerp(low, UP, clamp(over / 46, 0, 1));
    sp.t = th;
    lens.sil.classList.toggle("hi", over !== null);
    clipB.sil.classList.toggle("hi", over === null);
    read.textContent = over === null ? "rest" : Math.round(th) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, CZ);
      const d = Math.hypot(x - WX, y);
      over = d < 70 ? d : null;
      update();
    },
    leave: () => { over = null; update(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  update();
  return { set: (v) => { low = v; update(); }, destroy: bag.dispose };
}

hairline({
  name: "helpinghands",
  means: "Helping hands: the magnifier arm swings down over the two clips as the pointer comes near them, and lifts as it leaves.",
  rules: [1, 3, 5, 9],
  range: [-40, -30, -18],
  tour: [[240, 230], [200, 209], [170, 170], null],
  mount,
});

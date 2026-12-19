/**
 * Lever espresso: a tall boxy body on a drip tray, a round group head on its
 * front with the portafilter under it and a cup on the tray, and a long lever
 * rising from a pin over the group head. The pointer pulls the lever: the
 * further along the lever's arc, the further it swings down over the cup, on
 * a spring, and the read-out gives the pressure. At rest the lever stands
 * nearly upright, bright. The slider is the top pressure.
 *
 * The pattern: a continuous pull read along one screen axis, from the rest
 * tip to the pulled tip, both fixed.
 */
const { Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, seg, spring, stepS, disposer, mk, pointer, put, register, solid, rad } = HL;

const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const PV = [30, 18, 58], L = 56, A0 = 10, A1 = 98, REST = 0, V = [0.612, 0.612, 0.5];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function loop(c, d, r, n = 20) {
  let u = cross(d, Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]);
  const m = Math.hypot(...u); u = u.map((x) => x / m);
  const v = cross(u, d);
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])); });
}
const at = (a, d, k) => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k];
const dirOf = (deg) => [Math.sin(rad(deg)), 0, Math.cos(rad(deg))];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.3);
  const tip = (deg) => at(PV, dirOf(deg), L + 3);
  fit(C, [[-6, -4, 0], [46, 40, 0], [46, -4, 0], [-6, 40, 0], [0, 0, 76], tip(A0), tip(A1), [34, 46, 34]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const cyl = (x, y, r, b, z0, z1) => put(solid(g), prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1));
  const rod = (a, b, r, el, cap) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d), u = d.map((x) => x / n);
    const A = loop(a, u, r).map((q) => P(...q)), Bq = loop(b, u, r).map((q) => P(...q));
    el.setAttribute("d", poly(hull(A.concat(Bq))));
    if (cap) cap.setAttribute("d", u[0] * V[0] + u[1] * V[1] + u[2] * V[2] > 0 ? poly(Bq) : "");
  };
  box(-6, -4, 46, 40, 0, 5, 4, 1.5); // drip tray
  box(0, 0, 24, 36, 5, 76, 5, 1.8); // body
  cyl(30, 18, 5, 1, 5, 15); // cup
  cyl(30, 18, 8.5, 1.4, 40, 54); // group head
  cyl(30, 18, 6.5, 1, 34, 40); // portafilter basket
  rod([30, 24, 37], [33, 46, 35], 2, mk("path", { class: "sil" }, g), mk("path", { class: "nf lo" }, g));
  rod([30, 12, 58], [30, 24, 58], 2.6, mk("path", { class: "sil" }, g), mk("path", { class: "nf lo" }, g));
  const lever = mk("path", { class: "sil hi" }, g), grip = mk("path", { class: "sil hi" }, g), cap = mk("path", { class: "nf lo" }, g);

  let last = NaN;
  function draw(p) {
    const r = Math.round(p * 1000) / 1000;
    if (r === last) return;
    last = r;
    const d = dirOf(A0 + (A1 - A0) * r);
    rod(at(PV, d, -3), at(PV, d, L - 14), 1.8, lever);
    rod(at(PV, d, L - 16), at(PV, d, L + 2), 3.6, grip, cap);
  }
  const sp = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const t0 = P(...tip(A0)), t1 = P(...tip(A1)), ex = t1[0] - t0[0], ey = t1[1] - t0[1], ee = ex * ex + ey * ey;
  const lo = P(-6, 40, 0);
  function hit([sx, sy]) {
    if (sx < lo[0] - 12 || sx > t1[0] + 16 || sy < t0[1] - 12 || sy > P(46, 40, 0)[1] + 12) return -1;
    return clamp(((sx - t0[0]) * ex + (sy - t0[1]) * ey) / ee, 0, 1);
  }
  let cur = -1;
  function set(p) {
    cur = p;
    sp.t = p < 0 ? REST : p;
    read.textContent = p < 0 ? "rest" : Math.round(p * top) + " bar";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "leverespresso",
  means: "A lever espresso machine: the pointer pulls the tall lever down over the cup, and the read-out gives the pressure in bar.",
  rules: [1, 3, 5, 8],
  range: [6, 9, 12],
  tour: [[278, 116], [296, 214], [105, 251], null],
  mount,
});

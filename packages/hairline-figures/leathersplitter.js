/**
 * Leather splitter: a bench bed with two cheeks, a blade bar spanning them
 * with its blade low on the near side, a thickness dial on the bar, a leather
 * strip running under the blade, and a pull lever on the near cheek. The
 * pointer pulls the lever: the further along its arc, the further it swings
 * forward, the strip slides out past the blade and the dial turns, all on one
 * spring. At rest the lever leans back, bright. The slider is the thickest cut.
 *
 * The pattern: a continuous pull read along one screen axis, from the rest
 * tip to the pulled tip, both fixed.
 */
const { Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, spring, stepS, disposer, flatDot, mk, place, pointer, put, register, solid, rad } = HL;

const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const PV = [22, 89, 36], L = 46, A0 = -28, A1 = 62, REST = 0.12, V = [0.612, 0.612, 0.5];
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
  const C = Cam(45, 0.5, 2.2);
  const tip = (deg) => at(PV, dirOf(deg), L + 2);
  fit(C, [[-22, 0, 0], [44, 92, 0], [74, 26, 0], [-22, 92, 0], [12, 0, 42], tip(A0), tip(A1)], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, z0, z1, r, b, s = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const rod = (a, b, r, el, cap) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d), u = d.map((x) => x / n);
    const A = loop(a, u, r).map((q) => P(...q)), Bq = loop(b, u, r).map((q) => P(...q));
    el.setAttribute("d", poly(hull(A.concat(Bq))));
    if (cap) cap.setAttribute("d", u[0] * V[0] + u[1] * V[1] + u[2] * V[2] > 0 ? poly(Bq) : "");
  };
  block(0, 0, 44, 92, 0, 12, 5, 1.8); // bed
  block(12, 2, 32, 10, 12, 42, 3, 1.2); // far cheek
  const strip = solid(g);
  block(26, 12, 30, 80, 13.5, 21, 0.8, 0.4); // the blade, low on the near side of the bar
  block(14, 6, 28, 86, 21, 28, 2.5, 1); // blade bar
  put(solid(g), prism(P, front, disc(21, 46, 7), disc(21, 46, 5.8), 28, 33)); // thickness dial
  const mark = flatDot(g, C, 1.2, "dot m");
  block(12, 82, 32, 90, 12, 42, 3, 1.2); // near cheek
  rod([22, 88, 36], [22, 94, 36], 2.6, mk("path", { class: "sil" }, g), mk("path", { class: "nf lo" }, g));
  const lever = mk("path", { class: "sil hi" }, g), grip = mk("path", { class: "sil hi" }, g), cap = mk("path", { class: "nf lo" }, g);

  let last = NaN;
  function draw(p) {
    const r = Math.round(p * 1000) / 1000;
    if (r === last) return;
    last = r;
    block(-22, 28, 31 + 42 * r, 60, 12, 13.5, 2, 0.8, strip);
    const t = rad(-60 + 330 * r);
    place(mark, P(21 + 4 * Math.cos(t), 46 + 4 * Math.sin(t), 33));
    const d = dirOf(A0 + (A1 - A0) * r), o = [PV[0], PV[1] + 5, PV[2]];
    rod(at(o, d, -3), at(o, d, L - 12), 1.8, lever);
    rod(at(o, d, L - 14), at(o, d, L + 2), 3.4, grip, cap);
  }
  const sp = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const t0 = P(...tip(A0)), t1 = P(...tip(A1)), ex = t1[0] - t0[0], ey = t1[1] - t0[1], ee = ex * ex + ey * ey;
  const xl = P(-22, 92, 0)[0], xr = P(74, 26, 0)[0], yt = Math.min(t0[1], P(12, 0, 42)[1]), yb = P(44, 92, 0)[1];
  function hit([sx, sy]) {
    if (sx < xl - 12 || sx > xr + 12 || sy < yt - 12 || sy > yb + 12) return -1;
    return clamp(((sx - t0[0]) * ex + (sy - t0[1]) * ey) / ee, 0, 1);
  }
  let cur = -1;
  function set(p) {
    cur = p;
    sp.t = p < 0 ? REST : p;
    read.textContent = p < 0 ? "rest" : (0.4 + p * (top - 0.4)).toFixed(1) + " mm";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "leathersplitter",
  means: "A leather splitter: the pointer pulls the lever, drawing the strip out under the blade as the thickness dial turns.",
  rules: [1, 3, 5, 8],
  range: [2, 4, 6],
  tour: [[161, 100], [205, 168], [124, 162], null],
  mount,
});

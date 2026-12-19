/**
 * Air start unit: a wheeled ground cart for starting jet engines, a rounded
 * body with louvres down its side, a tow bar, and a hose reel on top whose
 * hose drops over the end and runs out along the ground to a coupling. The
 * pointer is where the coupling should lie: the hose pays out toward it on
 * springs and the coil on the reel thins as it goes. At rest a short loop of
 * hose lies out, the coupling bright. The slider is the hose's full length.
 *
 * The pattern: a continuous reach (two springs, angle and length); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rad, rings, r2, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const F = [26, 4], A0 = 0, A1 = 90, REST = [50, 28], LMIN = 10;

function tube(P, a, b, sec) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d);
  for (let i = 0; i < 3; i++) d[i] /= n;
  const z = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let u = [d[1] * z[2] - d[2] * z[1], d[2] * z[0] - d[0] * z[2], d[0] * z[1] - d[1] * z[0]];
  const m = Math.hypot(...u); u = u.map((x) => x / m);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  const R = (c) => sec.map((q) => P(c[0] + q.u * u[0] + q.v * v[0], c[1] + q.u * u[1] + q.v * v[1], c[2] + q.u * u[2] + q.v * v[2]));
  const ra = R(a), rb = R(b);
  return { sil: poly(hull(ra.concat(rb))), a: poly(ra), b: poly(rb) };
}
function ribbon(pts, w) {
  const L = [], R = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
    L.push([p[0] - dy * w, p[1] + dx * w]); R.push([p[0] + dy * w, p[1] - dx * w]);
  });
  return poly(L.concat(R.reverse()));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lmax = value;
  const C = Cam(45, 0.5, 2.5);
  const out = (a, l) => [F[0] + l * Math.cos(rad(a)), F[1] + l * Math.sin(rad(a)), 0];
  fit(C, [[-48, -18, 0], [-30, -18, 62], [20, 18, 62], out(0, 70), out(45, 70), out(90, 70)], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const wheel = (x, y0, y1) => { const s = solid(g), t = tube(P, [x, y0, 8], [x, y1, 8], circ(8, 24)); s.sil.setAttribute("d", t.sil); s.cr.setAttribute("d", poly(circ(3, 12).map((q) => P(x + q.u, y1, 8 + q.v)))); };

  // tow bar and far wheels, the body with its louvres, the near wheels
  const tb = solid(g), t0 = tube(P, [-46, 0, 10], [-30, 0, 14], circ(1.8, 12));
  tb.sil.setAttribute("d", t0.sil);
  wheel(-18, -18, -14); wheel(8, -18, -14);
  const [br, bi] = rings(-30, -14, 20, 14, 6, 1.6);
  const body = solid(g);
  put(body, prism(P, front, br, bi, 10, 36));
  let lv = "";
  for (let x = -24; x <= -4; x += 5) lv += seg(P(x, 14, 17), P(x, 14, 30));
  mk("path", { class: "nf lo", d: lv }, body.g);
  wheel(-18, 14, 18); wheel(8, 14, 18);

  // the reel: far flange, coil, near flange with its hub
  const RC = [6, 0, 48];
  const fl = (y0, y1) => tube(P, [RC[0], y0, RC[2]], [RC[0], y1, RC[2]], circ(12, 28));
  mk("path", { class: "sil", d: fl(-11, -9).sil }, g);
  const coil = mk("path", { class: "sil" }, g);
  const nf = solid(g);
  nf.sil.setAttribute("d", fl(9, 11).sil);
  nf.cr.setAttribute("d", poly(circ(3, 12).map((q) => P(RC[0] + q.u, 11, RC[2] + q.v))));

  // the hose over the end and along the ground, and its coupling
  const hose = mk("path", { class: "sil" }, g);
  const coup = solid(g);
  coup.sil.classList.add("hi");

  const sa = spring(REST[0]), sl = spring(REST[1]);
  let last = "";
  function draw(a, l) {
    const key = a + "," + l;
    if (key === last) return;
    last = key;
    const rc = 10 - (5 * l) / 70;
    coil.setAttribute("d", tube(P, [RC[0], -9, RC[2]], [RC[0], 9, RC[2]], circ(rc, 28)).sil);
    const N = out(a, l), dx = Math.cos(rad(a)), dy = Math.sin(rad(a));
    const pts = [[18.5, 2, 44], [21, 2.5, 38], [23.5, 3, 30], [25, 3.5, 18], [25.8, 4, 7], [F[0], F[1], 1.2]].map((p) => P(...p));
    for (let i = 1; i <= 12; i++) {
      const t = i / 12, bulge = Math.sin(Math.PI * t) * l * 0.12;
      pts.push(P(F[0] + dx * l * t - dy * bulge, F[1] + dy * l * t + dx * bulge, 1.2));
    }
    hose.setAttribute("d", ribbon(pts, 2.2));
    const c = tube(P, [N[0], N[1], 2.4], [N[0] + dx * 7, N[1] + dy * 7, 2.4], circ(2.8, 16));
    coup.sil.setAttribute("d", c.sil);
    coup.cr.setAttribute("d", c.b);
  }

  const B = register(stage, (dt) => { const m1 = stepS(sa, dt), m2 = stepS(sl, dt); draw(r2(sa.x), r2(sl.x)); return m1 || m2; });
  bag.add(B.unregister);

  function aim(p) {
    if (!p) return null;
    const [x, y] = unproj(C, p[0], p[1], 0), rx = x - F[0], ry = y - F[1];
    const l = Math.hypot(rx, ry), a = (Math.atan2(ry, rx) * 180) / Math.PI;
    if (l > lmax + 40 || a < A0 - 40 || a > A1 + 40) return null;
    return [clamp(a, A0, A1), clamp(l - 4, LMIN, lmax)];
  }
  function target(t) {
    const [a, l] = t ?? REST;
    sa.t = a; sl.t = l;
    read.textContent = t == null ? "rest" : Math.round(l / 4) + " m";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => target(aim(p)), leave: () => target(null) }));
  bag.add(() => svg.replaceChildren());
  target(null);
  return { set: (v) => { lmax = v; }, destroy: bag.dispose };
}

hairline({
  name: "airstartunit",
  means: "An air start unit: the hose pays off its reel and runs along the ground to lay its coupling where the pointer is.",
  rules: [1, 3, 5, 8],
  range: [40, 60, 70],
  tour: [[300, 270], [249, 300], [210, 260], null],
  mount,
});

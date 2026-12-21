/**
 * Radiotherapy machine: a linear accelerator's tall stand with its round drum,
 * an arm reaching out over the treatment couch and the treatment head at its
 * end, aimed at the patient lying on the couch. The pointer is the angle to
 * treat from: the gantry turns round the couch's long axis to face it, on a
 * spring. At rest it waits tilted to the far side, the head bright. The slider
 * is how quickly the gantry follows.
 *
 * The pattern: a continuous aim round one axis; the hit is read from the
 * axis's screen point, which never moves.
 */
const { Cam, circ, fit, facing, hull, poly, prism, proj, rings, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const VW = [0.612, 0.612, 0.5];
function tube(P, a, b, r0, r1, n = 22) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, e = d.map((x) => x / L);
  const f = Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (c, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, cs = Math.cos(t), sn = Math.sin(t);
    return P(c[0] + r * (cs * u[0] + sn * v[0]), c[1] + r * (cs * u[1] + sn * v[1]), c[2] + r * (cs * u[2] + sn * v[2]));
  });
  const dot = e[0] * VW[0] + e[1] * VW[1] + e[2] * VW[2];
  return { sil: poly(hull(ring(a, r0).concat(ring(b, r1)))), crease: Math.abs(dot) < 0.1 ? "" : poly(dot > 0 ? ring(b, r1 * 0.8) : ring(a, r0 * 0.8)) };
}
const disc = (x, y, r) => circ(r, 28).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const H = 64, R = 46, HX = -18, REST = -42, LIM = 120;
const pt = (th, r, x) => { const a = (th * Math.PI) / 180; return [x, r * Math.sin(a), H + r * Math.cos(a)]; };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.6);
  const ext = [[-100, -46, 0], [-100, 46, 0], [64, -14, 0], [64, 14, 0], [-100, -46, 112], [-72, 46, 112], [-72, 46, 0]];
  for (let t = -LIM; t <= LIM; t += 10) ext.push(pt(t, R + 18, HX - 12), pt(t, R + 18, HX + 12));
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const S = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, b ? i : null, z0, z1)); };
  S(-100, -46, -72, 46, 9, 2, 0, 112);
  put(solid(g), tube(P, [-73, 0, H], [-69, 0, H], 40, 40, 56));
  put(solid(g), tube(P, [-69, 0, H], [-67, 0, H], 9, 9, 24));
  // the couch and the patient
  S(-8, -16, 42, 16, 5, 1.5, 0, 3);
  S(2, -9, 32, 9, 4, 0, 3, 22);
  S(-58, -13, 64, 13, 5, 1.6, 22, 28);
  S(-40, -10, 46, 10, 8, 2, 28, 33);
  put(solid(g), prism(P, front, disc(-49, 0, 6.5), disc(-49, 0, 5.3), 28, 36));
  // the gantry
  const arm = solid(g), head = solid(g);
  head.sil.classList.add("hi");
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const t = sp.x;
    if (Math.abs(t - drawn) < 0.02) return;
    drawn = t;
    put(arm, tube(P, pt(t, R + 4, -69), pt(t, R + 4, HX), 9, 9));
    put(head, tube(P, pt(t, R + 14, HX), pt(t, R - 10, HX), 14, 9, 28));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const A = P(HX, 0, H);
  function retarget(p) {
    const dd = p ? Math.hypot(p[0] - A[0], p[1] - A[1]) : 1e9, over = dd < 170;
    if (over && dd > 10) {
      let best = sp.t, bc = -2;
      for (let t = -LIM; t <= LIM; t += 1) {
        const q = P(...pt(t, R, HX)), dx = q[0] - A[0], dy = q[1] - A[1];
        const c = (dx * (p[0] - A[0]) + dy * (p[1] - A[1])) / (Math.hypot(dx, dy) * dd);
        if (c > bc) { bc = c; best = t; }
      }
      sp.t = best;
    } else if (!over) sp.t = REST;
    read.textContent = over ? Math.round(sp.t) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => retarget(p), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "radiotherapy",
  means: "A radiotherapy machine: the gantry turns round the patient on the couch to treat from the pointer's side.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[275, 169], [215, 80], [166, 190], null],
  mount,
});

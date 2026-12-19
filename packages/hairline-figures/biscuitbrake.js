/**
 * Biscuit brake: two wooden rollers stacked between two cheeks on a board,
 * a crank on the near cheek, and a sheet of dough lying on the board that
 * rises over the nip and falls out the front. The pointer turns the crank:
 * the further right across the brake, the more turns, on a spring; the
 * rollers turn against each other, the stock behind shortens and the sheet in
 * front runs out. At rest a short tongue of dough has come through, bright.
 * The slider is the top speed in the read-out.
 *
 * The pattern: a continuous press read along one axis, pick by screen x.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XB = 27, YB = 36, ZB = 4, R = 6, XR = 22, ZL = ZB + R + 1.2, ZU = ZL + 2 * R + 1.2, ZN = (ZL + ZU) / 2, SW = 16, REST = 0.4, TMAX = 3;
const V = [0.612, 0.612, 0.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.55);
  const pts = [[-XB, -YB, 0], [XB, YB, 0], [XB, -YB, 0], [-XB, YB, 0], [-XB, -10, ZU + 10], [36, 10, ZU + 11], [36, -10, ZU - 11]];
  fit(C, pts, 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const tube = (a, b, r, n = 20) => {
    const d = [0, 1, 2].map((j) => b[j] - a[j]), L = Math.hypot(...d), e = d.map((x) => x / L), ref = Math.abs(e[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    let u = [e[1] * ref[2] - e[2] * ref[1], e[2] * ref[0] - e[0] * ref[2], e[0] * ref[1] - e[1] * ref[0]];
    const un = Math.hypot(...u); u = u.map((x) => x / un);
    const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
    const ring = (c) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
    return poly(hull(ring(a).concat(ring(b))));
  };
  // the sheet: a ribbon whose profile rises from the board to the nip and back down
  const zAt = (y) => { const t = clamp((Math.abs(y) - R - 1) / 14, 0, 1), s = t * t * (3 - 2 * t); return ZN - (ZN - ZB - 0.4) * s; };
  const ribbon = (ya, yb) => {
    const n = 18, edge = (x) => Array.from({ length: n + 1 }, (_, i) => { const y = ya + ((yb - ya) * i) / n; return P(x, y, zAt(y)); });
    return poly(edge(-SW).concat(edge(SW).reverse()));
  };

  box(-XB, -YB, XB, YB, 4, 1.8, 0, ZB);
  const back = mk("path", { class: "sil" }, g);
  box(-XR - 3, -10, -XR, 10, 2, 0.8, ZB, ZU + 10);
  const lower = mk("path", { class: "sil" }, g), lowMark = mk("path", { class: "nf lo" }, g);
  lower.setAttribute("d", tube([-XR, 0, ZL], [XR, 0, ZL], R, 28));
  const out = mk("path", { class: "sil hi" }, g);
  const upper = mk("path", { class: "sil" }, g), upMark = mk("path", { class: "nf lo" }, g);
  upper.setAttribute("d", tube([-XR, 0, ZU], [XR, 0, ZU], R, 28));
  box(XR, -10, XR + 3, 10, 2, 0.8, ZB, ZU + 10);
  const axle = mk("path", { class: "sil" }, g), arm = mk("path", { class: "sil" }, g), knob = mk("path", { class: "sil" }, g);
  axle.setAttribute("d", tube([XR + 3, 0, ZU], [XR + 6, 0, ZU], 2, 16));

  const sp = spring(REST);
  let last = NaN;
  const mark = (z, a) => {
    const c = Math.cos(a), s = Math.sin(a);
    return V[1] * c + V[2] * s > 0.15 ? seg(P(-XR + 2, R * c, z + R * s), P(XR - 2, R * c, z + R * s)) : "";
  };
  function draw(v) {
    const r = Math.round(v * 1000) / 1000;
    if (r === last) return;
    last = r;
    const a = 0.5 + r * Math.PI * 2, L = Math.min(YB - 2, R + 2 + r * 8.5);
    back.setAttribute("d", ribbon(-YB + 2 + r * 3, -R - 0.2));
    out.setAttribute("d", ribbon(R + 0.2, L));
    lowMark.setAttribute("d", mark(ZL, -a + 1));
    upMark.setAttribute("d", mark(ZU, a));
    const end = [XR + 6, 9 * Math.cos(a), ZU + 9 * Math.sin(a)];
    arm.setAttribute("d", tube([XR + 6, 0, ZU], end, 1.3, 14));
    knob.setAttribute("d", tube(end, [XR + 13, end[1], end[2]], 1.7, 14));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const scr = pts.map((q) => P(...q)), xs = scr.map((q) => q[0]), ys = scr.map((q) => q[1]);
  const X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys);
  function hit([sx, sy]) {
    if (sx < X0 - 10 || sx > X1 + 10 || sy < Y0 - 10 || sy > Y1 + 10) return -1;
    return clamp((sx - X0 - 10) / (X1 - X0 - 20), 0, 1);
  }
  let cur = -1;
  function set(p) {
    cur = p;
    sp.t = p < 0 ? REST : REST + p * TMAX;
    read.textContent = p < 0 ? "rest" : Math.round((p * top) / 5) * 5 + " rpm";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "biscuitbrake",
  means: "Biscuit brake: the pointer turns the crank, the twin rollers turn and the sheet of dough feeds through and runs out the front.",
  rules: [1, 3, 5, 8],
  range: [10, 30, 60],
  tour: [[120, 200], [200, 130], [283, 142], null],
  mount,
});

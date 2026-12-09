/**
 * Paper machine: the dry end of a paper machine, a long bed with a frame
 * along its back, four dryer cylinders set high and low on their bearings,
 * the sheet running off the last one down to a reel spool on its stand. The
 * pointer is the order coming in: the nearer it sits to the reel, the more
 * paper winds on and the spool grows, on a spring. At rest the spool is part
 * wound and bright. The slider is how much the spool can grow.
 *
 * The pattern: a continuous falloff (one spring on the spool's radius); the
 * hit is on the bed's plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RX = [12, 30, 48, 66], RZ = [24, 34, 24, 34], RR = 7, XR = 96, ZR = 26, R0 = 9, ZB = 6;

function rod(P, a, b, r, n = 32) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), w = d.map((v) => v / L);
  const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  let u = cr(w, Math.abs(w[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]);
  const lu = Math.hypot(...u); u = u.map((v) => v / lu);
  const v = cr(w, u);
  const ring = (c, rr) => {
    const o = [];
    for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, cs = Math.cos(t) * rr, sn = Math.sin(t) * rr; o.push(P(c[0] + u[0] * cs + v[0] * sn, c[1] + u[1] * cs + v[1] * sn, c[2] + u[2] * cs + v[2] * sn)); }
    return o;
  };
  const near = (p) => 0.612 * (p[0] + p[1]) + 0.5 * p[2], cap = near(b) >= near(a) ? b : a;
  return { sil: poly(hull(ring(a, r).concat(ring(b, r)))), crease: poly(ring(cap, r - Math.min(1.2, r * 0.25))) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let grow = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[0, -4, 0], [116, 34, 0], [116, -4, 0], [0, 34, 0], [XR, 0, ZR + R0 + 12], [XR, 30, ZR + R0 + 12], [10, -2, 44]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (parent, x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(parent); put(s, prism(P, front, o, i, z0, z1)); return s; };

  box(g, 0, -4, 116, 34, 4, 1.4, 0, ZB);
  box(g, 4, -3, 76, 0, 1.4, 0.5, ZB, 44);
  RX.forEach((x, i) => {
    put(solid(g), rod(P, [x, 1, RZ[i]], [x, 28, RZ[i]], RR, 36));
    box(g, x - 3, 28.5, x + 3, 31.5, 1.2, 0.5, ZB, RZ[i] - 2);
    put(solid(g), rod(P, [x, 28, RZ[i]], [x, 32, RZ[i]], 2.2, 16));
  });
  const sheet = mk("path", { class: "nf lo" }, g);
  box(g, XR - 4, -3, XR + 4, 0, 1.4, 0.5, ZB, ZR);
  put(solid(g), rod(P, [XR, -2, ZR], [XR, 3, ZR], 2.6, 16));
  const reel = solid(g);
  const nearStub = solid(g);
  put(nearStub, rod(P, [XR, 27, ZR], [XR, 32, ZR], 2.6, 16));
  box(g, XR - 4, 30, XR + 4, 33, 1.4, 0.5, ZB, ZR - 3);

  const rs = spring(R0);
  let drawn = NaN;
  function draw(r) {
    if (Math.abs(r - drawn) < 1e-3) return;
    drawn = r;
    put(reel, rod(P, [XR, 3, ZR], [XR, 27, ZR], r, 48));
    let d = "";
    for (const y of [3, 27]) d += "M" + P(RX[3], y, RZ[3] + RR).join(",") + "L" + P(XR - 2, y, ZR + r).join(",");
    sheet.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const m = stepS(rs, dt); draw(rs.x); return m; });
  bag.add(B.unregister);

  function retarget(t) {
    rs.t = t === null ? R0 : 5 + grow * t;
    reel.sil.classList.toggle("hi", true);
    read.textContent = t === null ? "rest" : Math.round((rs.t * rs.t - 6.25) * 3.2) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZB);
      const out = x < -10 || x > 125 || y < -15 || y > 45;
      retarget(out ? null : clamp(1 - Math.hypot(x - XR, y - 15) / 100, 0, 1));
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  draw(R0);
  retarget(null);
  return { set: (v) => { grow = v; }, destroy: bag.dispose };
}

hairline({
  name: "papermachine",
  means: "The dry end of a paper machine: the reel spool grows as the pointer nears it.",
  rules: [1, 3, 5, 8],
  range: [4, 9, 12],
  tour: [[150, 170], [230, 210], [262, 226], null],
  mount,
});

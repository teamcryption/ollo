/**
 * Space robot: a station module, a long cylinder with ring frames and a
 * hatch on its end, and a two-link robot arm on a turret on top holding a
 * small satellite with two solar wings in its grip. The pointer is where the
 * satellite should go: the arm slews round its turret to face it, on a
 * spring. At rest it reaches out to the near side, the satellite bright. The
 * slider is how quickly the arm follows.
 *
 * The pattern: a continuous aim (an angle on a spring); the hit is on the
 * plane of the module's axis, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -55, X1 = 55, R = 16, ZC = R, TOP = ZC + R, PZ = TOP + 10, L1 = 34, L2 = 30, E1 = 0.75, E2 = -0.35;
const REST = 0.55;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  const reach = L1 * Math.cos(E1) + L2 * Math.cos(E2) + 14, ext = [[X0, -R, 0], [X1, R, 0], [X0, R, 2 * R], [X1, -R, 2 * R]];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; ext.push([reach * Math.cos(a), reach * Math.sin(a), PZ + L1 * Math.sin(E1) + 8]); }
  fit(C, ext, 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the module: the hull of its two end rings, ring frames, the near end face with a hatch
  const ringX = (x, r, z = ZC, n = 40) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(x, r * Math.cos(a), z + r * Math.sin(a)); });
  const arcX = (x) => Array.from({ length: 21 }, (_, i) => { const a = -0.4 + (i / 20) * Math.PI; return P(x, R * Math.cos(a), ZC + R * Math.sin(a)); });
  mk("path", { class: "sil", d: poly(hull(ringX(X0, R).concat(ringX(X1, R)))) }, g);
  mk("path", { class: "nf lo", d: open(arcX(-30)) + open(arcX(-6)) + open(arcX(30)) }, g);
  mk("path", { class: "nf", d: poly(ringX(X1, R)) }, g);
  mk("path", { class: "nf lo", d: poly(ringX(X1, R - 3)) + poly(ringX(X1, 6)) }, g);
  // the turret on top
  put(solid(g), prism(P, front, disc(0, 0, 8, 28), disc(0, 0, 7, 28), TOP - 2, PZ));

  // the arm: two tubes and joints; the satellite at its tip, painted before or after the arm by depth
  const armG = mk("g", {}, g), satG = mk("g", {}, g);
  const l1 = mk("path", { class: "sil" }, armG), j1 = mk("path", {}, armG), l2 = mk("path", { class: "sil" }, armG), j2 = mk("path", {}, armG);
  const wingF = mk("path", {}, satG), sat = solid(satG), wingN = mk("path", {}, satG);
  sat.sil.classList.add("hi");
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function tube(a, b, r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d), u = d.map((x) => x / n);
    let w = [u[1], -u[0], 0]; const wn = Math.hypot(...w) || 1; w = w.map((x) => x / wn);
    const v = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const ring = (c) => Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * w[j] + Math.sin(t) * v[j]))); });
    return poly(hull(ring(a).concat(ring(b))));
  }
  const ball = (c, r) => poly(Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return P(c[0] + r * Math.cos(t) * 0.707, c[1] - r * Math.cos(t) * 0.707, c[2] + r * Math.sin(t) * 1.15); }));

  function draw(a) {
    if (a === last) return;
    last = a;
    const ca = Math.cos(a), sa = Math.sin(a), s0 = [0, 0, PZ];
    const e = [ca * L1 * Math.cos(E1), sa * L1 * Math.cos(E1), PZ + L1 * Math.sin(E1)];
    const t = [e[0] + ca * L2 * Math.cos(E2), e[1] + sa * L2 * Math.cos(E2), e[2] + L2 * Math.sin(E2)];
    l1.setAttribute("d", tube(s0, e, 3)); j1.setAttribute("d", ball(e, 4.2));
    l2.setAttribute("d", tube(e, t, 2.6)); j2.setAttribute("d", ball(t, 3.4));
    const c = [t[0] + ca * 7, t[1] + sa * 7, t[2] - 2];
    const [o, i] = rings(-5, -5, 5, 5, 1.6, 0.8), rot = (ring) => ring.map((q) => ({ u: c[0] + q.u * ca - q.v * sa, v: c[1] + q.u * sa + q.v * ca, nu: q.nu * ca - q.nv * sa, nv: q.nu * sa + q.nv * ca }));
    put(sat, prism(P, front, rot(o), rot(i), c[2] - 5, c[2] + 5));
    const wing = (sgn) => { const p = (dx, dy) => P(c[0] + dx * ca - dy * sa, c[1] + dx * sa + dy * ca, c[2]); const y0 = 7 * sgn, y1 = 25 * sgn; return poly([p(-4, y0), p(4, y0), p(4, y1), p(-4, y1)]) + seg(p(0, y0), p(0, y1)) + seg(p(-4, 5 * sgn), p(4, 5 * sgn)); };
    const nearSide = -sa - ca < 0 ? 1 : -1;
    wingF.setAttribute("d", wing(-nearSide)); wingN.setAttribute("d", wing(nearSide));
    if (t[0] + t[1] < 0) satG.after(armG); else armG.after(satG);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  function aim(p) {
    if (!p) sp.t = REST;
    else { const target = Math.atan2(p[1], p[0]); sp.t = sp.x + wrap(target - sp.x); }
    const deg = Math.round(((p ? sp.t : REST) * 180 / Math.PI % 360 + 360) % 360);
    read.textContent = p ? deg + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (q) => { const [x, y] = unproj(C, q[0], q[1], PZ); aim(Math.hypot(x, y) > 6 && Math.hypot(x, y) < 110 ? [x, y] : null); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "spacerobot",
  means: "A robot arm on a space station module holding a satellite: it slews round to face where the pointer is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[147, 97], [330, 150], [100, 200], null],
  mount,
});

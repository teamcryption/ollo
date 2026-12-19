/**
 * TV studio: a curved backdrop of screens round a low stage, a curved news
 * desk with two anchors behind it, two studio cameras on pedestals and a grid
 * of lamps on a gantry. The pointer is the shot: both cameras roll along
 * their rail and swing round, and every lamp tips to aim at it; the nearer camera is bright. At rest the
 * cameras hold on the desk, one bright. The slider is how quickly they follow.
 *
 * The pattern: a continuous aim (a spring on each coordinate); the hit is on
 * the floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
/** A footprint turned by a about its own origin, then set down at (x, y). */
const turn = (ring, a, x, y) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: x + q.u * c - q.v * s, v: y + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

/** The camera and the few builders: boxes, rounds, loaves, marks on a wall or a top. */
function kit(svg, S, ext, cy = 164) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, Math.min(0.9, Math.min(x1 - x0, y1 - y0) * 0.3));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r, r > 12 ? 72 : 28), b ? disc(x, y, r - b, r > 12 ? 72 : 28) : null, z0, z1));
    return s;
  };
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 24).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const pill = (a, b, r) => poly(hull(ball(a, r).concat(ball(b, r))));
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  return { C, P, front, g, line, box, cyl, pill, fy, fx };
}

const W = 118, SC = 46, Q = Math.PI / 4, REST = [44, 46], GZ = 100, TWO = Math.PI * 2;
const RAIL = 58, CAMS = [1.94, -0.37], FAV = 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, front, g, line, box, cyl } = kit(svg, 1.62, [[0, W, -5], [W, 0, -5], [W, W, -5], [8, 88, GZ + 5]], 165);
  box(g, 0, 0, W, W, -5, 0, 8);
  const arc = (r, a0, a1, z, n = 30) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return P(SC + r * Math.cos(a), SC + r * Math.sin(a), z); });
  // the backdrop: a thick curved wall, open to us, with five screens on it
  const b0 = Q + Math.PI - 1.35, b1 = Q + Math.PI + 1.35;
  line(g, poly([...arc(45, b0, b1, 58), ...arc(45, b1, b1, 0, 1), ...arc(41, b1, b0, 0), ...arc(45, b0, b0, 0, 1)]), "sil");
  line(g, open(arc(41, b0, b1, 58)));
  for (let k = 0; k < 5; k++) {
    const s = b0 + 0.06 + k * 0.52, e = s + 0.46;
    line(g, poly(fillet([...arc(41, s, e, 52, 8), ...arc(41, e, s, 16, 8)], Array(18).fill(1.5), 2)), "");
    line(g, open(arc(41, s + 0.07, e - 0.07, 30 + ((k * 7) % 12), 6)) + open(arc(41, s + 0.07, e - 0.16, 25 + ((k * 7) % 12), 6)));
  }
  // the stage, two anchors, and the desk curved before them
  cyl(g, SC, SC, 38, 0, 3, 1.6);
  const spot = line(g, "", "nf dash");
  const blob = (pts) => poly(hull(pts.flatMap(([x, y, z, r]) => { const c = P(x, y, z); return circ(r * C.S, 22).map((q) => [c[0] + q.u, c[1] + q.v]); })));
  for (const [x, y] of [[SC + 10, SC - 12], [SC - 12, SC + 10]]) {
    line(g, blob([[x - 3, y + 3, 20, 3.4], [x + 3, y - 3, 20, 3.4], [x - 3, y + 3, 30, 3], [x + 3, y - 3, 30, 3]]), "sil");
    line(g, blob([[x, y, 41, 5.2]]), "sil");
  }
  const d0 = Q - 1.15, d1 = Q + 1.15;
  line(g, poly([...arc(17, d0, d1, 23), ...arc(30, d1, d1, 23, 1), ...arc(30, d1, d0, 19), ...arc(30, d0, d0, 23, 1)]), "sil");
  line(g, poly([...arc(28, d0 + 0.06, d1 - 0.06, 19), ...arc(27, d1 - 0.06, d0 + 0.06, 3)]), "sil");
  line(g, open(arc(30, d0, d1, 23)) + open(arc(27.6, d0 + 0.1, d1 - 0.1, 13)) + open(arc(27.4, d0 + 0.1, d1 - 0.1, 8)));

  // the gantry: two posts and a ladder of bars between them, across the view
  const E0 = [6, 92], E1 = [92, 6], mid = (t, o = 0) => [E0[0] + (E1[0] - E0[0]) * t + o, E0[1] + (E1[1] - E0[1]) * t + o];
  for (const [x, y] of [E0, E1]) { cyl(g, x, y, 5, 0, 2); cyl(g, x, y, 1.8, 2, GZ, 0); }
  const bar = (a, b, z) => line(g, blob([[...a, z, 1.5], [...b, z, 1.5]]), "sil");
  bar(mid(0, -9), mid(1, -9), GZ);
  for (const t of [0, 0.25, 0.5, 0.75, 1]) bar(mid(t, -9), mid(t, 6), GZ);
  bar(mid(0, 6), mid(1, 6), GZ);
  const lamps = [0.08, 0.29, 0.5, 0.71, 0.92].map((t) => ({ c: [...mid(t, 6), GZ - 12], yoke: line(g, "", "nf sil"), body: line(g, "", "sil"), lens: line(g, "", "") }));

  // the cameras: pedestal, then body, lens and viewfinder turning on it
  const BODY = rings(-13, -6, 10, 6, 2, 1), FIND = rings(-9, -4, 1, 4, 1.2, 0.8);
  line(g, open(arc(RAIL - 2.5, -0.62, 2.19, 0, 48)) + open(arc(RAIL + 2.5, -0.62, 2.19, 0, 48)));
  const cams = CAMS.map((t) => {
    const gr = mk("g", {}, g), x = SC + RAIL * Math.cos(t), y = SC + RAIL * Math.sin(t), ped = mk("g", {}, gr);
    cyl(ped, x, y, 10, 0, 3, 1.4); cyl(ped, x, y, 3.6, 3, 16, 0); cyl(ped, x, y, 2.4, 16, 24, 0); cyl(ped, x, y, 5, 23, 25);
    const barrel = line(gr, "", "sil"), glass = line(gr, "", ""), body = solid(gr), find = solid(gr);
    return { t, x, y, x0: x, y0: y, ped, barrel, glass, body, find };
  });

  /** A round can from radius r0 at s0 to r1 at s1 along the unit vector d from c: its outline and its front ring. */
  function can(c, d, s0, r0, s1, r1) {
    const n = Math.hypot(d[0], d[1]) || 1, u = [-d[1] / n, d[0] / n, 0], v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    const ring = (s, r) => Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * TWO, q = (j) => c[j] + d[j] * s + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]); return P(q(0), q(1), q(2)); });
    return [poly(hull(ring(s0, r0).concat(ring(s1, r1)))), poly(ring(s1, r1 * 0.78))];
  }
  const tx = spring(REST[0], { k: 100 * value, c: 18 * Math.sqrt(value) }), ty = spring(REST[1], { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "", over = null;
  function draw() {
    const key = tx.x.toFixed(2) + "," + ty.x.toFixed(2);
    if (key === last) return;
    last = key;
    for (const l of lamps) {
      const d = [tx.x - l.c[0], ty.x - l.c[1], -l.c[2]], n = Math.hypot(...d), [o, f] = can(l.c, d.map((q) => q / n), -7, 4.4, 8, 7);
      l.yoke.setAttribute("d", seg(P(l.c[0], l.c[1], GZ - 1), P(l.c[0], l.c[1], l.c[2] + 4)));
      l.body.setAttribute("d", o); l.lens.setAttribute("d", f);
    }
    // each pedestal rolls along the rail toward the shot, as far as its stop
    const turnTo = Math.atan2(ty.x - SC, tx.x - SC), out = clamp(Math.hypot(tx.x - SC, ty.x - SC) / 40, 0, 1);
    for (const c of cams) {
      const t = c.t + (Q - c.t) * 0.55 * out * Math.max(0, Math.cos(turnTo - Q)) ** 2;
      c.x = SC + RAIL * Math.cos(t); c.y = SC + RAIL * Math.sin(t);
      const o0 = P(c.x0, c.y0, 0), o1 = P(c.x, c.y, 0);
      c.ped.setAttribute("transform", `translate(${(o1[0] - o0[0]).toFixed(2)} ${(o1[1] - o0[1]).toFixed(2)})`);
      const a = Math.atan2(ty.x - c.y, tx.x - c.x), T = (r) => turn(r, a, c.x, c.y), dx = Math.cos(a), dy = Math.sin(a);
      put(c.body, prism(P, front, T(BODY[0]), T(BODY[1]), 25, 39));
      put(c.find, prism(P, front, T(FIND[0]), T(FIND[1]), 39, 45));
      const [o, f] = can([c.x, c.y, 32], [dx, dy, 0], 10, 4.2, 20, 5.8), near = dx + dy > 0;
      c.barrel.setAttribute("d", o);
      c.glass.setAttribute("d", near ? f : "");
      // the lens is painted before the body when it points away from us
      if (near !== c.near) { c.near = near; if (near) c.find.g.after(c.barrel, c.glass); else c.body.g.before(c.barrel, c.glass); }
    }
    spot.setAttribute("d", poly(ringAt(P, disc(clamp(tx.x, 12, W - 12), clamp(ty.x, 12, W - 12), 9, 40), 0)));
  }
  const B = register(stage, (dt) => { const a = stepS(tx, dt), b = stepS(ty, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget() {
    const [x, y] = over ?? REST, d = cams.map((c) => Math.hypot(x - c.x0, y - c.y0)), act = over ? (d[0] < d[1] ? 0 : 1) : FAV;
    tx.t = x; ty.t = y;
    cams.forEach((c, k) => { for (const e of [c.body.sil, c.find.sil, c.barrel]) e.classList.toggle("hi", k === act); });
    const c = cams[act];
    read.textContent = over ? ((Math.round((Math.atan2(y - c.y0, x - c.x0) * 360) / TWO) + 360) % 360) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => { over = unproj(C, p[0], p[1], 0).map((q) => clamp(q, -10, W + 25)); retarget(); }, leave: () => { over = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { tx.k = ty.k = 100 * v; tx.c = ty.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "tvstudio",
  means: "A television studio: both cameras roll along their rail and, with the lamps above the desk, aim where the pointer is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 270], [110, 200], [290, 200], null],
  mount,
});

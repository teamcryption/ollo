/**
 * Padel court: a court in a cage, glass at the ends and corners with mesh
 * above it, a low net across the middle and a pair of glass doors in each
 * long side. The pointer is where the ball is played: the player runs there,
 * the ball comes over the net from the other one, and the doors swing wider
 * the nearer the pointer is to them. At rest a rally is on and the doors are
 * ajar. The slider is how far the doors open.
 *
 * The pattern: a continuous aim on springs (terrain); the hit is on the
 * court, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rad, ringAt, rings, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 1.86, L = 118, W = 56, Y0 = -16, Y1 = 72, G = 19, H = 29, LOW = 21, DA = 41, DB = 77, NX = L / 2, REST = [104, 12];

/** The few solids this figure is built from, on one projection. */
function kit(P, front, S) {
  const sh = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const line = (...pts) => open(pts.map((p) => P(...p)));
  const shape = (...pts) => poly(pts.map((p) => P(...p)));
  const path = (par, cls, d = "") => mk("path", { class: cls, d }, par);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1, b = 0.6) => { const s = solid(par); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  /** A round solid from radius a at z0 to radius b at z1. */
  const cone = (x, y, a, b, z0, z1) => ({
    sil: poly(hull(ringAt(P, sh(circ(a, 24), x, y), z0).concat(ringAt(P, sh(circ(b, 24), x, y), z1)))),
    crease: b > 1 ? open(ringAt(P, run(sh(circ(b - 0.6, 24), x, y), front), z1)) : "",
  });
  /** An ellipse standing up to the viewer, round a screen point. */
  const oval = ([cx, cy], rx, ry = rx, t = 0) => poly(Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2, u = rx * S * Math.cos(a), v = ry * S * Math.sin(a);
    return [cx + u * Math.cos(t) - v * Math.sin(t), cy + u * Math.sin(t) + v * Math.cos(t)];
  }));
  const person = (par) => ({ body: solid(par), head: path(par, "sil") });
  const stand = (p, x, y, z, h, r) => { put(p.body, cone(x, y, r * 0.6, r, z, z + h)); p.head.setAttribute("d", oval(P(x, y, z + h + r * 0.8), r * 0.85)); };
  return { line, shape, path, box, cone, oval, person, stand };
}
function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wide = value, over = null, last = "";
  const C = Cam(45, 0.5, S);
  fit(C, [[-6, Y0, -5], [L + 6, Y1, -5], [L + 6, Y0, -5], [-6, Y1, -5], [0, 0, H + 14]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const { line, shape, path, box, cone, oval, person, stand } = kit(P, front, S);

  box(g, -6, Y0, L + 6, Y1, -5, 0, 5, 1.4);
  path(g, "nf", shape([0, 0, 0], [L, 0, 0], [L, W, 0], [0, W, 0]));
  path(g, "nf lo", line([22, 0, 0], [22, W, 0]) + line([L - 22, 0, 0], [L - 22, W, 0]) + line([22, W / 2, 0], [L - 22, W / 2, 0]));

  /** A run of cage between two ground points: glass to G, mesh over it to h. */
  const cage = (par, a, b, h, parts, cls, mesh) => {
    const q = (f, z) => [lerp(a[0], b[0], f), lerp(a[1], b[1], f), z];
    path(par, cls, shape(q(0, 0), q(1, 0), q(1, h), q(0, h)));
    let d = line(q(0, G), q(1, G)), e = "";
    for (let i = 1; i < parts; i++) d += line(q(i / parts, 0), q(i / parts, h));
    path(par, "nf", d);
    if (mesh) {
      const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4.6);
      for (let i = 1; i < n; i++) e += line(q(i / n, G), q(i / n, h));
      for (let z = G + 5; z < h - 1; z += 5) e += line(q(0, z), q(1, z));
    }
    if (mesh) for (let i = 0; i < parts; i++) e += line(q((i + 0.3) / parts, 5), q((i + 0.6) / parts, G - 5));
    path(par, "nf lo", e);
  };
  const lamp = (par, x, y, sx) => { put(solid(par), cone(x, y, 1, 1, 0, H + 9)); box(par, x - 5 + sx, y - 2, x + 5 + sx, y + 2, H + 8, H + 12, 1, 0.6); };
  const side = (par, y, cls, mesh) => {
    cage(par, [0, y], [28, y], H, 1, cls, mesh); cage(par, [28, y], [DA, y], LOW, 1, cls, mesh);
    cage(par, [DB, y], [L - 28, y], LOW, 1, cls, mesh); cage(par, [L - 28, y], [L, y], H, 1, cls, mesh);
    path(par, "nf sil", line([DA, y, 0], [DA, y, LOW], [DB, y, LOW], [DB, y, 0]));
  };
  const far = mk("g", {}, g), mid = mk("g", {}, g), near = mk("g", {}, g);
  const leaf = (par, y, hx, s) => ({ y, hx, s, a: path(par, "nf sil"), b: path(par, "nf lo") });
  const doors = [leaf(far, 0, DA, 1), leaf(far, 0, DB, -1)];
  lamp(far, 0, 0, 5);
  cage(far, [0, 0], [0, W], H, 2, "nf sil", true);
  side(far, 0, "nf sil", true);
  lamp(far, L, 0, -5);

  // the net, and who plays on either side of it
  const man = () => { const a = mk("g", {}, mid); return { g: a, arm: path(a, "nf sil"), who: person(a), bat: path(a, "sil"), hole: path(a, "nf lo") }; };
  const back = mk("g", {}, mid), net = mk("g", {}, mid), fore = mk("g", {}, mid);
  let mesh = "";
  for (let y = 3; y < W; y += 5) mesh += line([NX, y, 0], [NX, y, 8]);
  path(net, "sil", shape([NX, 0, 0], [NX, W, 0], [NX, W, 10], [NX, 0, 10]));
  path(net, "nf lo", mesh + line([NX, 0, 4], [NX, W, 4])); path(net, "nf", line([NX, 0, 8], [NX, W, 8]));
  const men = [man(), man(), man(), man()], guide = path(g, "dash nf"), bl = path(g, "sil hi");
  g.append(near);
  side(near, W, "nf sil", false);
  doors.push(leaf(near, W, DA, 1), leaf(near, W, DB, -1));
  cage(near, [L, 0], [L, W], H, 2, "nf sil", false);
  lamp(far, 0, W, 5);

  const px = spring(REST[0]), py = spring(REST[1]), op = spring(8), op2 = spring(5);
  function draw() {
    const x = px.x, y = py.x, key = [x, y, op.x, op2.x].map((v) => v.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const X = L - x, Y = W - y, side1 = x > NX ? 1 : -1;
    const at = (f) => [lerp(X, x, f), lerp(Y, y, f), 12 + 4 * 20 * f * (1 - f)], pts = [];
    for (let i = 0; i <= 30; i++) pts.push(at(i / 30));
    guide.setAttribute("d", line(...pts));
    bl.setAttribute("d", oval(P(...at(0.7)), 3.4));
    [[x, y, side1], [X, Y, -side1], [NX + side1 * 26 + (x - NX) * 0.3, clamp(W + 2 - y, 8, W - 8), side1], [NX - side1 * 26 - (x - NX) * 0.3, clamp(y - 2, 8, W - 8), -side1]].forEach(([u, v, s], i) => {
      const m = men[i], c = P(u - s * 7, v + 2, 13);
      stand(m.who, u, v, 0, 13, 3.6);
      m.arm.setAttribute("d", open([P(u, v + 3, 10), c]));
      m.bat.setAttribute("d", oval([c[0], c[1] - 5], 2.9, 3.6, -s * 0.3)); m.hole.setAttribute("d", oval([c[0], c[1] - 5], 1.4, 1.9, -s * 0.3));
      (u > NX ? fore : back).append(m.g);
    });
    doors.forEach((d) => {
      const o = d.y ? 1 : -1, a = rad(d.y ? op.x : op2.x), len = 18, q = (f, z) => [d.hx + d.s * len * f * Math.cos(a), d.y + o * len * f * Math.sin(a), z];
      d.a.setAttribute("d", shape(q(0, 0.5), q(1, 0.5), q(1, LOW - 1), q(0, LOW - 1)));
      d.b.setAttribute("d", line(q(0.85, 8), q(0.85, 12)) + line(q(0.25, 5), q(0.6, 15)));
    });
  }
  const B = register(stage, (dt) => { let m = false; for (const s of [px, py, op, op2]) if (stepS(s, dt)) m = true; draw(); return m; });
  bag.add(B.unregister);

  function aim() {
    const [x, y] = over ?? REST, f = (Y) => clamp(1.12 - Math.hypot(x - NX, (y - Y) * 0.35) / 60, 0.05, 1);
    px.t = x; py.t = y; op.t = over ? wide * f(W) : wide * 0.1; op2.t = over ? wide * f(0) : wide * 0.06;
    read.textContent = over ? (Math.hypot(2 * x - L, 2 * y - W) * 0.17).toFixed(1) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); over = x < -30 || y < -44 || x > L + 12 || y > Y1 + 8 ? null : [x < NX ? clamp(x, 10, NX - 11) : clamp(x, NX + 11, L - 8), clamp(y, 8, W - 8)]; aim(); },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  aim();
  return { set: (v) => { wide = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "padelcourt",
  means: "A padel court in its glass and mesh cage: the rally runs to the pointer, and the glass doors swing wider as it nears them.",
  rules: [1, 3, 5, 8],
  range: [50, 85, 110],
  tour: [[151, 187], [110, 165], [290, 215], null],
  mount,
});

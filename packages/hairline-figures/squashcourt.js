/**
 * Squash court: the front wall with its tin and lines, a side wall sloping
 * down to the glass back wall and its door, and the boxes on the floor. The
 * pointer is where the striker waits: the ball comes off the front wall and
 * bounces down the court to meet the racket, the rings count the bounces, and
 * the other player clears to the open side. At rest the ball drops in short.
 * The slider is how high the ball comes off the wall.
 *
 * The pattern: a continuous aim on springs (terrain); the hit is on the
 * floor, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rad, ringAt, rings, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 2.15, W = 66, L = 92, H = 50, HB = 24, T = 3.5, M = [20, 43, 62, 78], REST = [46, 58];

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
  let lift = value, over = null, last = "";
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, -T, H], [-T, L + 4, -5], [W + 4, L + 4, -5], [W + 4, -T, H], [-T, -T, -5]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const { line, shape, path, box, oval, person, stand } = kit(P, front, S);

  box(g, -T, -T, W + 4, L + 4, -5, 0, 2, 1);
  // the side wall, its top sloping to the back, then the front wall
  path(g, "sil", poly(hull([[0, 0, 0], [-T, L, 0], [0, L, 0], [0, L, HB], [-T, L, HB], [-T, -T, H], [0, -T, H]].map((p) => P(...p)))));
  path(g, "nf lo", line([0, 0, H], [0, L, HB], [0, L, 0]) + line([0, 0, H - 7], [0, L, HB - 6]));
  path(g, "sil", shape([0, 0, 0], [W, 0, 0], [W, -T, 0], [W, -T, H], [-T, -T, H], [0, 0, H]));
  path(g, "nf lo", line([0, 0, 0], [0, 0, H], [W, 0, H], [W, 0, 0]));
  path(g, "nf", line([0, 0, H - 7], [W, 0, H - 7]) + line([0, 0, 21], [W, 0, 21]) + line([0, 0, 6], [W, 0, 6]));
  let tin = "";
  for (let x = 4; x < W; x += 4) tin += line([x, 0, 0.6], [x, 0, 5.4]);
  path(g, "nf lo", tin);
  // the floor's lines
  path(g, "nf", line([0, 51, 0], [W, 51, 0]) + line([W / 2, 51, 0], [W / 2, L, 0]) + line([0, 69, 0], [18, 69, 0], [18, 51, 0]) + line([W, 69, 0], [W - 18, 69, 0], [W - 18, 51, 0]));

  const marks = M.map(() => path(g, "nf")), shot = path(g, "dash nf"), trail = path(g, "nf");
  const layer = mk("g", {}, g);
  const player = () => { const a = mk("g", {}, layer); return { g: a, arm: path(a, "nf sil"), who: person(a), bat: path(a, "sil"), str: path(a, "nf lo") }; };
  const me = player(), you = player(), bg = mk("g", {}, g), bl = path(bg, "sil hi");
  // the glass back wall: five sheets, the middle one a door
  const gl = [0, 14, 26, 40, 52, W].map((x) => line([x, L, 0], [x, L, HB])).join("");
  path(g, "nf lo", gl + line([4, L, 9], [9, L, 18]) + line([43, L, 7], [48, L, 16]) + line([56, L, 7], [62, L, 18]));
  path(g, "nf sil", shape([0, L, 0], [W, L, 0], [W, L, HB], [0, L, HB]));
  path(g, "nf", line([26, L, 0], [26, L, HB - 4], [40, L, HB - 4], [40, L, 0]) + line([37.5, L, 9], [37.5, L, 13]));

  const px = spring(REST[0]), py = spring(REST[1]), up = spring(value);
  /** The ball's height, d down the court from the wall. */
  const high = (d) => {
    if (d <= M[0]) return lerp(30, 0, (d / M[0]) ** 2);
    let k = 1; while (k < M.length && d > M[k]) k++;
    const a = M[k - 1], b = M[k] ?? 92, f = (d - a) / (b - a);
    return 4 * up.x * 0.74 ** (k - 1) * f * (1 - f);
  };
  function draw() {
    const x = px.x, y = py.x, key = [x, y, up.x].map((v) => v.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const side = clamp((x - W / 2) / 16, -1, 1), ox0 = W / 2 - side * 21, oy0 = clamp(120 - y, 34, 80);
    const hx = lerp(W / 2, x, 0.15), at = (d) => [lerp(hx, x - 7, d / y), d, Math.max(0, high(d)) + 2];
    const pts = [];
    for (let i = 0; i <= 60; i++) pts.push(at((i / 60) * y));
    trail.setAttribute("d", line(...pts));
    shot.setAttribute("d", line([ox0 + 8, oy0, 22], [hx, 0, 30]));
    M.forEach((m, k) => { const q = at(m); marks[k].setAttribute("d", m < y ? shape(...circ(5 - k * 0.5, 24).map((c) => [q[0] + c.u, q[1] + c.v, 0])) : ""); });
    const b = at(y); bl.setAttribute("d", oval(P(...b), 2.9));
    const pose = (p, X, Y, s) => {
      stand(p.who, X, Y, 0, 18, 4.6);
      const c = P(X - 8 * s, Y + 3 * s, 14), h = P(X - 2.5 * s, Y + 2.5 * s, 10);
      p.arm.setAttribute("d", open([h, c]));
      p.bat.setAttribute("d", oval([c[0], c[1] - 5], 3.2, 4.4, -0.35 * s));
      p.str.setAttribute("d", oval([c[0], c[1] - 5], 2.2, 3.4, -0.35 * s));
    };
    pose(me, x + 5, y + 3, 1);
    pose(you, ox0, oy0, -1);
    if (x + y < ox0 + oy0) layer.append(me.g, you.g); else layer.append(you.g, me.g);
  }
  const B = register(stage, (dt) => { let m = false; for (const s of [px, py, up]) if (stepS(s, dt)) m = true; draw(); return m; });
  bag.add(B.unregister);

  function aim() {
    const [x, y] = over ?? REST;
    px.t = x; py.t = y; up.t = lift;
    const n = M.filter((m) => m < y).length;
    read.textContent = over ? n + (n === 1 ? " bounce" : " bounces") : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); over = x < -36 || y < -36 || x > W + 16 || y > L + 16 ? null : [clamp(x, 14, W - 12), clamp(y, 26, L - 9)]; aim(); },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  aim();
  return { set: (v) => { lift = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "squashcourt",
  means: "A glass-backed squash court: the ball comes off the front wall and bounces down to the player where the pointer is.",
  rules: [1, 3, 5, 8],
  range: [8, 15, 24],
  tour: [[113, 223], [200, 250], [285, 205], null],
  mount,
});

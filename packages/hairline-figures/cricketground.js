/**
 * Cricket ground: an oval field inside its rope, the pitch in the middle with
 * a wicket at either end, a sight screen behind each and the pavilion with
 * its balcony and clock gable on the far side. The pointer is where the
 * batter sends the ball: it runs out over the grass, the fielders close on it
 * less the further off they are, and the runs grow with the distance, four at
 * the rope. At rest a ball is on its way past cover. The slider is how hard
 * the fielders chase.
 *
 * The pattern: a continuous aim on springs (terrain); the hit is on the
 * field, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rad, ringAt, rings, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 1.62, R = 88, RX = 78, RY = 60, CY = 14, HIT = [-13, CY], REST = [34, 46];
const FIELD = [[-50, 2], [-34, 44], [4, 62], [30, 30], [52, 4], [26, -16], [-14, -26], [-54, 30], [60, 34]];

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
  let chase = value, over = null, last = "";
  const C = Cam(45, 0.5, S);
  fit(C, [[-62, -62, -5], [62, 62, -5], [62, -62, -5], [-62, 62, -5], [-20, -76, 46]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const { line, shape, path, box, cone, oval, person, stand } = kit(P, front, S);
  const loop = (rx, ry) => circ(1, 96).map((q) => [q.u * rx, CY + q.v * ry, 0]);

  put(solid(g), prism(P, front, circ(R, 96), circ(R - 1.8, 96), -5, 0));
  path(g, "nf", shape(...loop(RX, RY)));
  path(g, "nf lo", shape(...loop(RX - 2.5, RY - 2.5)) + shape(...loop(43, 32)));

  // the pavilion: ground floor, balcony on posts, hipped roof and clock gable
  const A = -38, B0 = 38, Y0 = -78, YF = -60;
  box(g, A, Y0, B0, YF, 0, 13, 0.8, 0.6);
  path(g, "nf", [-32, -22, 14, 24].map((x) => shape([x, YF, 2.5], [x + 7, YF, 2.5], [x + 7, YF, 9], [x, YF, 9])).join("") + line([-5, YF, 0], [-5, YF, 10], [5, YF, 10], [5, YF, 0]));
  path(g, "nf lo", line([0, YF, 0], [0, YF, 10]));
  box(g, A + 2, Y0, B0 - 2, YF - 5, 13, 23, 0.8, 0.6);
  path(g, "nf lo", [-30, -18, 10, 22].map((x) => shape([x, YF - 5, 14], [x + 8, YF - 5, 14], [x + 8, YF - 5, 21], [x, YF - 5, 21])).join(""));
  let rail = "";
  for (let x = A + 4; x < B0; x += 4) rail += line([x, YF, 13], [x, YF, 16.5]);
  path(g, "nf lo", rail); path(g, "nf", line([A, YF, 16.5], [B0, YF, 16.5]) + [A, -19, 19, B0].map((x) => line([x, YF, 13], [x, YF, 23])).join(""));
  const eave = [[A - 2, Y0 - 1, 23], [B0 + 2, Y0 - 1, 23], [B0 + 2, YF + 2, 23], [A - 2, YF + 2, 23]], r0 = [A + 10, -68.5, 35], r1 = [B0 - 10, -68.5, 35];
  path(g, "sil", poly(hull([...eave, r0, r1].map((p) => P(...p)))));
  path(g, "nf", line(r0, r1) + line(eave[3], r0) + line(eave[2], r1) + line(eave[1], r1));
  path(g, "sil", shape([-9, YF + 2, 23], [9, YF + 2, 23], [9, YF + 2, 29], [0, YF + 2, 38], [-9, YF + 2, 29]));
  path(g, "sil", shape([9, YF + 2, 29], [0, YF + 2, 38], [0, -68.5, 38], [9, -68.5, 29]));
  path(g, "nf", shape(...circ(3.6, 24).map((q) => [q.u, YF + 2, 29.5 + q.v]))); path(g, "nf lo", line([0, YF + 2, 32], [0, YF + 2, 29.5], [1.8, YF + 2, 29.5]));
  path(g, "nf sil", line([0, -68.5, 38], [0, -68.5, 50])); path(g, "sil", shape([0, -68.5, 50], [11, -68.5, 48], [0, -68.5, 44]));

  // the sight screens, and the pitch between them
  const screen = (par, x) => {
    box(par, x - 1.2, CY - 15, x + 1.2, CY + 15, 2, 20, 0.6, 0.5);
    path(par, "nf lo", [-9, -3, 3, 9].map((d) => line([x + 1.2, CY + d, 2.4], [x + 1.2, CY + d, 19.4])).join(""));
    path(par, "nf", [-11, 11].map((d) => line([x + 1.2, CY + d, 2], [x + 1.2, CY + d, 0])).join(""));
  };
  screen(g, -RX - 2);
  path(g, "sil", shape([-19, CY - 5, 0], [19, CY - 5, 0], [19, CY + 5, 0], [-19, CY + 5, 0]));
  path(g, "nf lo", line([-12, CY - 5, 0], [-12, CY + 5, 0]) + line([12, CY - 5, 0], [12, CY + 5, 0]));
  const trail = path(g, "nf hi"), crowd = mk("g", {}, g);
  const wicket = (x) => { const w = mk("g", {}, crowd); path(w, "nf sil", [-1.6, 0, 1.6].map((d) => line([x, CY + d, 0], [x, CY + d, 8])).join("") + line([x, CY - 1.8, 8], [x, CY + 1.8, 8])); return { g: w, k: x + CY }; };
  const still = [wicket(-16), wicket(16)];
  const ump = mk("g", {}, crowd), bat = mk("g", {}, crowd), bt = path(bat, "sil");
  stand(person(ump), 22, CY, 0, 11.5, 3); still.push({ g: ump, k: 22 + CY + 1 });
  stand(person(bat), -10, CY + 5, 0, 11.5, 3); still.push({ g: bat, k: CY - 4 });
  const men = FIELD.map(([x, y]) => { const a = mk("g", {}, crowd); return { x, y, g: a, who: person(a), X: spring(x), Y: spring(y) }; });
  const ball = mk("g", {}, crowd), bl = path(ball, "sil hi");
  const near = mk("g", {}, g); screen(near, RX + 1);

  const px = spring(REST[0]), py = spring(REST[1]);
  function draw() {
    const x = px.x, y = py.x, key = [x, y, ...men.flatMap((m) => [m.X.x, m.Y.x])].map((v) => v.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const n = Math.hypot(x - HIT[0], y - HIT[1]) || 1, hop = (f) => 40 * f * (1 - f), pts = [];
    for (let i = 0; i <= 60; i++) pts.push([lerp(HIT[0], x, i / 60), lerp(HIT[1], y, i / 60), hop(i / 60) + 1]);
    trail.setAttribute("d", line(...pts));
    bl.setAttribute("d", oval(P(x, y, 3), 3.2));
    const dx = (x - HIT[0]) / n, dy = (y - HIT[1]) / n, h = [-9, CY + 2, 8];
    bt.setAttribute("d", poly(hull([[0, 0, 1], [0, 0, -1], [dx * 10, dy * 10, 1.4], [dx * 10, dy * 10, -1.4]].map(([a, b, c]) => P(h[0] + a, h[1] + b, h[2] + c)))));
    men.forEach((m) => stand(m.who, m.X.x, m.Y.x, 0, 11.5, 3.1));
    [...still, { g: ball, k: x + y }, ...men.map((m) => ({ g: m.g, k: m.X.x + m.Y.x }))].sort((a, b) => a.k - b.k).forEach((q) => crowd.append(q.g));
  }
  const B = register(stage, (dt) => { let m = false; for (const s of [px, py, ...men.flatMap((q) => [q.X, q.Y])]) if (stepS(s, dt)) m = true; draw(); return m; });
  bag.add(B.unregister);

  function aim() {
    const [x, y] = over ?? REST;
    px.t = x; py.t = y;
    for (const m of men) {
      const n = Math.hypot(x - m.x, y - m.y) || 1, go = chase * clamp(1.2 - n / 110, 0.1, 1) * Math.max(0, n - 8);
      m.X.t = m.x + ((x - m.x) / n) * go; m.Y.t = m.y + ((y - m.y) / n) * go;
    }
    const f = over ? over[2] : 0, n = f > 0.94 ? 4 : f > 0.68 ? 3 : f > 0.42 ? 2 : 1;
    read.textContent = over ? n + (n === 1 ? " run" : " runs") : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      // the near sight screen would hide the ball, so the reach draws in a little in front of it
      const [x, y] = unproj(C, p[0], p[1], 0), rx = RX - (x > 0 ? 20 * Math.exp(-(((y - CY) / 18) ** 2)) : 0), f = Math.hypot(x / rx, (y - CY) / RY), k = Math.min(1, 0.96 / (f || 1));
      over = Math.hypot(x, y) > R + 24 ? null : [x * k, CY + (y - CY) * k, f * k]; aim();
    },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  aim();
  return { set: (v) => { chase = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "cricketground",
  means: "A cricket ground with its pavilion: the ball runs out to where the pointer is, the fielders close in, and the rope is four.",
  rules: [1, 3, 5, 8],
  range: [0.2, 0.62, 0.85],
  tour: [[200, 152], [105, 170], [200, 235], null],
  mount,
});

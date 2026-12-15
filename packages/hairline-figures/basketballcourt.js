/**
 * Basketball court: half a court with its painted key and three-point line,
 * a hoop on its stand at the far end and three tiers of spectators along the
 * side. The pointer is where the shot is taken: the player runs there, the
 * ball hangs on its arc to the rim, and the crowd level with the player gets
 * to its feet, less and less further along. At rest a shot is on its way from
 * the wing. The slider is how high the ball is thrown.
 *
 * The pattern: a continuous aim on two springs (terrain); the hit is on the
 * floor, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rad, ringAt, rings, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 2.08, X0 = -33, X1 = 84, Y0 = -8, Y1 = 84, HX = 42, HY = 10.5, RIM = 36, REST = [17, 56], M = 0.17;
const TIERS = [[-31, 21], [-21.5, 14], [-12, 7]], SEATS = [8, 23.5, 39, 54.5, 70];
/** The few solids this figure is built from, on one projection. */
function kit(P, front, S) {
  const sh = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const line = (...pts) => open(pts.map((p) => P(...p)));
  const shape = (...pts) => poly(pts.map((p) => P(...p)));
  const path = (par, cls, d = "") => mk("path", { class: cls, d }, par);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => { const s = solid(par); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  /** A round solid from radius a at z0 to radius b at z1. */
  const cone = (x, y, a, b, z0, z1) => ({
    sil: poly(hull(ringAt(P, sh(circ(a, 28), x, y), z0).concat(ringAt(P, sh(circ(b, 28), x, y), z1)))),
    crease: b > 1 ? open(ringAt(P, run(sh(circ(b - 0.6, 28), x, y), front), z1)) : "",
  });
  /** A ball: its outline, and an arc of it (a0 to a1, degrees) drawn at k of its radius. */
  const ball = (x, y, z, r, k = 1, a0 = 0, a1 = 360) => {
    const c = P(x, y, z), pts = [];
    for (let i = 0; i <= 28; i++) { const a = rad(a0 + (a1 - a0) * i / 28); pts.push([c[0] + r * S * k * Math.cos(a), c[1] + r * S * k * Math.sin(a)]); }
    return a1 - a0 === 360 ? poly(pts) : open(pts);
  };
  return { line, shape, path, box, cone, ball };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let loft = value, over = null, last = "";
  const C = Cam(45, 0.5, S);
  fit(C, [[X0, Y0, -5], [X1, Y1, -5], [X1, Y0, -5], [X0, Y1, -5], [HX, 0, 60], [X0, Y0, 38]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const { line, shape, path, box, cone, ball } = kit(P, front, S);

  box(g, X0, Y0, X1, Y1, -5, 0, 3, 1.2);
  const arc = (x, y, r, a0, a1) => { const p = []; for (let i = 0; i <= 40; i++) { const a = rad(lerp(a0, a1, i / 40)); p.push([x + r * Math.cos(a), y + r * Math.sin(a), 0]); } return line(...p); };
  path(g, "nf", shape([4, 0, 0], [80, 0, 0], [80, 80, 0], [4, 80, 0]) + line([HX - 33, 0, 0], [HX - 33, HY, 0]) + line([HX + 33, 0, 0], [HX + 33, HY, 0]) + arc(HX, HY, 33, 0, 180));
  path(g, "nf lo", shape([HX - 11, 0, 0], [HX + 11, 0, 0], [HX + 11, 31, 0], [HX - 11, 31, 0]) + arc(HX, 31, 11, 0, 180) + arc(HX, 80, 11, 180, 360));

  // the stands, back tier first, and the people on each
  const person = (par) => ({ body: solid(par), head: path(par, "sil") });
  const stand = (p, x, y, z, h, r) => { put(p.body, cone(x, y, r * 0.62, r, z, z + h)); p.head.setAttribute("d", ball(x, y, z + h + r * 0.75, r * 0.85)); };
  const crowd = [];
  TIERS.forEach(([x, z], i) => {
    box(g, x, 0, x + 9.5, 78, 0, z, 1, 0.8);
    SEATS.forEach((y) => crowd.push({ x: x + 4, y: y + (i % 2) * 3 - 1, z, el: person(g), s: spring(0), last: NaN }));
  });

  // the hoop: stand, arm, board, rim and net
  box(g, HX - 5, -7, HX + 5, 0, 0, 3, 1.5, 0.8);
  box(g, HX - 1.5, -5, HX + 1.5, -2, 3, 42, 1, 0.6);
  box(g, HX - 13, 1.5, HX + 13, 3.5, 32, 52, 0.8, 0.5);
  path(g, "nf lo", shape([HX - 4.5, 3.5, 37], [HX + 4.5, 3.5, 37], [HX + 4.5, 3.5, 45], [HX - 4.5, 3.5, 45]));
  const hoop = (r, z) => circ(r, 28).map((q) => [HX + q.u, HY + q.v, z]);
  const net = [];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, b = a + Math.PI / 8, c = b + Math.PI / 8; const q = (t, r, z) => [HX + r * Math.cos(t), HY + r * Math.sin(t), z]; net.push(line(q(a, 6, RIM), q(b, 4.4, RIM - 5), q(c, 3.6, RIM - 10)), line(q(c, 6, RIM), q(b, 4.4, RIM - 5), q(a, 3.6, RIM - 10))); }
  path(g, "nf lo", net.join(""));
  path(g, "nf sil", shape(...hoop(6, RIM)));

  const guide = path(g, "dash nf"), spot = path(g, "nf lo"), player = person(g), arms = path(g, "nf sil"), bl = path(g, "sil hi"), seam = path(g, "nf lo");
  const px = spring(REST[0]), py = spring(REST[1]), up = spring(value);
  function draw() {
    const x = px.x, y = py.x, key = [x, y, up.x].map((v) => v.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const n = Math.hypot(HX - x, HY - y) || 1, dx = (HX - x) / n, dy = (HY - y) / n;
    const at = (f) => [lerp(x + dx * 4, HX, f), lerp(y + dy * 4, HY, f), lerp(25, RIM + 1, f) + 4 * up.x * f * (1 - f)], pts = [];
    for (let i = 0; i <= 32; i++) pts.push(at(i / 32));
    guide.setAttribute("d", line(...pts));
    spot.setAttribute("d", shape(...circ(7, 28).map((q) => [x + q.u, y + q.v, 0])));
    stand(player, x, y, 0, 13, 3.4);
    arms.setAttribute("d", line([x + dy * 3.4, y - dx * 3.4, 12], [x + dy * 4.4 + dx * 3, y - dx * 4.4 + dy * 3, 22]) + line([x - dy * 3.4, y + dx * 3.4, 12], [x - dy * 4.4 + dx * 3, y + dx * 4.4 + dy * 3, 22]));
    const b = at(0.5);
    bl.setAttribute("d", ball(...b, 5));
    seam.setAttribute("d", ball(b[0] - 3.4, b[1] + 3.4, b[2], 4.4, 1, -48, 48) + ball(b[0] + 3.4, b[1] - 3.4, b[2], 4.4, 1, 132, 228));
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const s of [px, py, up]) if (stepS(s, dt)) m = true;
    draw();
    for (const c of crowd) { if (stepS(c.s, dt)) m = true; if (!(Math.abs(c.s.x - c.last) < 0.01)) { c.last = c.s.x; stand(c.el, c.x, c.y, c.z, 5 + c.s.x, 3.1); } }
    return m;
  });
  bag.add(B.unregister);

  function aim() {
    const [x, y] = over ?? REST;
    px.t = x; py.t = y; up.t = loft;
    for (const c of crowd) c.s.t = over ? 9 * clamp(1.15 - Math.abs(c.y - y) / 40, 0, 1) : 4 * clamp(1 - Math.abs(c.y - 62) / 18, 0, 1);
    read.textContent = over ? (Math.hypot(HX - x, HY - y) * M).toFixed(1) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); over = x < X0 - 12 || y < Y0 - 45 || x > X1 + 14 || y > Y1 + 14 ? null : [clamp(x, 9, 76), clamp(y, 24, 77)]; aim(); },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  aim();
  return { set: (v) => { loft = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "basketballcourt",
  means: "Half a basketball court: the player shoots from where the pointer is, the ball arcs to the hoop and the crowd beside it stands.",
  rules: [1, 3, 5, 8],
  range: [8, 18, 26],
  tour: [[120, 190], [200, 250], [280, 190], null],
  mount,
});

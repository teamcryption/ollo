/**
 * Beach volleyball court: a sand court marked with tape, the net across its
 * middle, two palms, a parasol and a lounger along the far side. The pointer
 * is where the ball will come down: a player runs there with arms up, another
 * sends the ball from across the net, and the palms lean the way it flies.
 * At rest a lob is on its way over. The slider is how high the lob goes.
 *
 * The pattern: a continuous aim on springs (terrain); the hit is on the sand,
 * which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rad, ringAt, rings, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const { rrect } = HL;
const S = 1.95, X0 = -14, X1 = 110, Y0 = -30, Y1 = 62, NX = 50, W = 54, NT = 27, REST = [82, 16];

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
  let lob = value, over = null, last = "";
  const C = Cam(45, 0.5, S);
  fit(C, [[X0, Y0, -5], [X1, Y1, -5], [X1, Y0, -5], [X0, Y1, -5], [0, -16, 78]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const { line, shape, path, box, cone, oval, person, stand } = kit(P, front, S);

  { const s = solid(g); put(s, prism(P, front, rrect(X0, Y0, X1, Y1, 20, 12), rrect(X0 + 1.6, Y0 + 1.6, X1 - 1.6, Y1 - 1.6, 18.4, 12), -5, 0)); }
  path(g, "nf", shape([2, 0, 0], [98, 0, 0], [98, W, 0], [2, W, 0]));
  // ripples in the sand
  const rip = (x, y, n) => line(...Array.from({ length: 13 }, (_, i) => [x + (i / 12) * n, y - (i / 12) * n * 0.3 + 1.2 * Math.sin((i / 12) * Math.PI * 4), 0]));
  path(g, "nf lo", rip(12, 44, 14) + rip(22, 12, 12) + rip(66, 14, 14) + rip(80, 50, 12) + rip(34, -12, 14));

  // the palms: a curved trunk and seven leaves, drawn again as they lean
  const palm = (x, y, h, R) => ({ x, y, h, R, trunk: path(g, "sil"), bands: path(g, "nf lo"), leaves: [0, 1, 2, 3, 4, 5, 6].map(() => ({ a: path(g, "sil"), b: path(g, "nf lo") })) });
  const palms = [palm(-2, -19, 56, 21), palm(17, -21, 38, 16)];
  function grow(p, lean) {
    const c = (f) => [p.x + (6 + lean) * f * f, p.y + (3 - lean) * f * f, p.h * f], n = 12, l = [], r = [];
    for (let i = 0; i <= n; i++) { const q = P(...c(i / n)), w = lerp(2.6, 1.3, i / n) * S; l.push([q[0] - w, q[1]]); r.push([q[0] + w, q[1]]); }
    p.trunk.setAttribute("d", poly(l.concat(r.reverse())));
    p.bands.setAttribute("d", [2, 4, 6, 8, 10].map((i) => open([l[i], [(l[i][0] + r[n - i][0]) / 2, l[i][1] + 2], r[n - i]])).join(""));
    const t = c(1);
    p.leaves.forEach((e, i) => {
      const a = rad(225 + [0, 50, -50, 100, -100, 150, -150][i]), ux = Math.cos(a), uy = Math.sin(a), A = [], D = [], mid = [];
      for (let k = 0; k <= 10; k++) {
        const f = k / 10, d = p.R * f, z = t[2] + 9 * f - 20 * f * f, w = 3.6 * Math.sin(Math.PI * Math.min(1, f * 0.92 + 0.08)) ** 0.8, x = t[0] + ux * d + lean * 0.5 * f, y = t[1] + uy * d - lean * 0.5 * f;
        A.push(P(x - uy * w, y + ux * w, z)); D.push(P(x + uy * w, y - ux * w, z)); mid.push(P(x, y, z));
      }
      e.a.setAttribute("d", poly(A.concat(D.reverse()))); e.b.setAttribute("d", open(mid));
    });
  }

  // the parasol over its lounger
  box(g, 64, -24, 92, -13, 3, 5.5, 1.2, 0.8);
  path(g, "nf sil", line([67, -13, 3], [67, -13, 0]) + line([89, -13, 3], [89, -13, 0]));
  path(g, "nf lo", [70, 75, 80].map((x) => line([x, -23.5, 5.5], [x, -13.5, 5.5])).join(""));
  path(g, "sil", shape([84, -24, 5.5], [84, -13, 5.5], [93, -13, 15], [93, -24, 15]));
  put(solid(g), cone(66, -22, 1, 1, 0, 34));
  const rim = circ(17, 48).map((q) => P(66 + q.u, -22 + q.v, 30)), top = P(66, -22, 42);
  path(g, "sil", poly(hull(rim.concat([top]))));
  path(g, "nf lo", [3, 10, 17, 24, 45].map((i) => open([top, rim[i]])).join(""));

  const behind = mk("g", {}, g), net = mk("g", {}, g), ahead = mk("g", {}, g);
  put(solid(net), cone(NX, -3, 1.2, 1.2, 0, NT + 2));
  let mesh = "";
  for (let y = 2; y < W; y += 4) mesh += line([NX, y, 15], [NX, y, NT]);
  for (let z = 18; z < NT; z += 3) mesh += line([NX, -2, z], [NX, W + 2, z]);
  path(net, "nf lo", mesh);
  path(net, "sil", shape([NX, -2, NT - 2], [NX, W + 2, NT - 2], [NX, W + 2, NT], [NX, -2, NT]));
  path(net, "nf", line([NX, -2, 15], [NX, W + 2, 15]));
  put(solid(net), cone(NX, W + 3, 1.2, 1.2, 0, NT + 2));

  const man = () => { const a = mk("g", {}, behind); return { g: a, arms: path(a, "nf sil"), who: person(a) }; };
  const team = [man(), man(), man(), man()], guide = path(g, "dash nf"), spot = path(ahead, "nf"), bl = path(g, "sil hi"), seam = path(g, "nf lo");
  const px = spring(REST[0]), py = spring(REST[1]), up = spring(value);
  function draw() {
    const x = px.x, y = py.x, key = [x, y, up.x].map((v) => v.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const X = 2 * NX - x, Y = W - y, side = Math.sign(x - NX) || 1;
    const at = (f) => [lerp(X, x, f), lerp(Y, y, f), 24 + 4 * up.x * f * (1 - f)], pts = [];
    for (let i = 0; i <= 40; i++) pts.push(at(i / 40));
    guide.setAttribute("d", line(...pts));
    const b = P(...at(0.66)), R = 5 * S;
    bl.setAttribute("d", oval(b, 5));
    seam.setAttribute("d", [0, 1, 2].map((k) => { const a = rad(k * 120 - 90); return open(Array.from({ length: 9 }, (_, i) => { const f = i / 8, t = a + 0.9 * f * f; return [b[0] + R * 0.94 * f * Math.cos(t), b[1] + R * 0.94 * f * Math.sin(t)]; })); }).join(""));
    spot.setAttribute("d", shape(...circ(7, 28).map((q) => [x + q.u, y + q.v, 0])));
    const put4 = [[x, y, 1], [X, Y, 1], [NX + side * 16 + (x - NX) * 0.2, clamp(W + 4 - y, 8, 46), 0], [NX - side * 16 - (x - NX) * 0.2, clamp(y, 8, 46), 0]];
    put4.forEach(([u, v, hi], i) => {
      const m = team[i];
      stand(m.who, u, v, 0, 14, 3.6);
      const c = P(u, v, 13), k = 3.4 * S;
      m.arms.setAttribute("d", hi ? open([[c[0] - k, c[1]], [c[0] - k * 1.5, c[1] - 22]]) + open([[c[0] + k, c[1]], [c[0] + k * 1.5, c[1] - 22]]) : open([[c[0] - k, c[1]], [c[0] - k * 1.9, c[1] + 11]]) + open([[c[0] + k, c[1]], [c[0] + k * 1.9, c[1] + 11]]));
    });
    put4.map((q, i) => [q[0] + q[1], q[0], i]).sort((a, c) => a[0] - c[0]).forEach(([, u, i]) => (u < NX ? behind : ahead).append(team[i].g));
    palms.forEach((p) => grow(p, (x - NX) * 0.24));
  }
  const B = register(stage, (dt) => { let m = false; for (const s of [px, py, up]) if (stepS(s, dt)) m = true; draw(); return m; });
  bag.add(B.unregister);

  function aim() {
    const [x, y] = over ?? REST;
    px.t = x; py.t = y; up.t = lob;
    read.textContent = over ? (Math.hypot(2 * (x - NX), 2 * y - W) * 0.167).toFixed(1) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); over = x < X0 - 6 || y < Y0 - 30 || x > X1 + 8 || y > Y1 + 8 ? null : [x < NX ? clamp(x, 10, NX - 12) : clamp(x, NX + 12, 92), clamp(y, 8, W - 6)]; aim(); },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  aim();
  return { set: (v) => { lob = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "beachvolleyball",
  means: "A beach volleyball court under palms: the ball lobs over the net to where the pointer is and the players run to meet it.",
  rules: [1, 3, 5, 8],
  range: [10, 22, 34],
  tour: [[167, 201], [110, 215], [290, 245], null],
  mount,
});

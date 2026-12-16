/**
 * Baseball park: a fan-shaped field with its diamond, mound and dugouts, the
 * outfield wall with terraced stands and a scoreboard behind it, and a light
 * mast at each end. The pointer is where the ball comes down: its arc swings
 * from the plate to that spot, dropping a curtain of height marks to the
 * grass. At rest a hit hangs out to left field, bright. The slider is how high
 * the ball is hit.
 *
 * The pattern: a continuous aim (a spring on each coordinate), hit on the ground.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const A = 170, R = 150, H = 150, S = 1.24, DEG = Math.PI / 180, REST = [44, 92];
const pol = (r, a) => [A + r * Math.cos(a * DEG), A + r * Math.sin(a * DEG)];
const arc = (r, a, b, n = 40) => Array.from({ length: n + 1 }, (_, i) => pol(r, a + (b - a) * i / n));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let high = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[A, A, -6], [A - 186, A, 0], [A, A - 186, 0], [38, 38, 62], [60, 60, 0]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const at = (pts, z) => pts.map(([x, y]) => P(x, y, z));
  const path = (d, cls = "", to = g) => mk("path", { d, class: cls }, to);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, to = g) => { const [o, i] = rings(x0, y0, x1, y1, r, 0.8), s = solid(to); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const ring = (x, y, r) => circ(r, 32).map((q) => [x + q.u, y + q.v]);

  // the ground: one fan, its point toward the viewer
  const fan = fillet([[A + 6, A + 6], ...arc(186, 178, 272, 30)], [26, 8, ...Array(29).fill(0.01), 8], 8);
  path(poly(hull(at(fan, -6).concat(at(fan, 0)))), "sil");
  path(open(at(fillet([pol(184, 178.6), [A + 4, A + 4], pol(184, 271.4)], [0.01, 25, 0.01], 8).slice(8, -8), 0)), "nf lo");

  // terraces behind the wall: far row first
  for (const [a, b, end] of [[184, 216, 184], [234, 266, 266]]) {
    for (let i = 3; i >= 0; i--) {
      const r = R + 5 + i * 7.5, z0 = i ? 8 + i * 6 : 0, z1 = 14 + i * 6;
      path(poly([...at(arc(r, a, b), z1), ...at(arc(r + 7.5, b, a), z1)]), i === 3 ? "sil" : "");
      path(poly([...at(arc(r, a, b), z1), ...at(arc(r, b, a), z0)]));
    }
    const prof = [[R + 5, 0]];
    for (let i = 0; i < 4; i++) prof.push([R + 5 + i * 7.5, 14 + i * 6], [R + 12.5 + i * 7.5, 14 + i * 6]);
    prof.push([R + 35, 0]);
    path(poly(prof.map(([r, z]) => P(...pol(r, end), z))), "sil");
    for (const k of [0.33, 0.67]) {
      const t = a + (b - a) * k;
      path(open([0, 1, 2, 3].flatMap((i) => [P(...pol(R + 5 + i * 7.5, t), 14 + i * 6), P(...pol(R + 12.5 + i * 7.5, t), 14 + i * 6)])), "nf lo");
    }
  }
  // the scoreboard, square to the plate, on two legs
  const face = (u, z, d = 0) => { const [x, y] = pol(R + 18 + d, 225); return P(x + u * 0.7071, y - u * 0.7071, z); };
  for (const u of [-17, 17]) path(poly([face(u - 2, 0), face(u + 2, 0), face(u + 2, 30), face(u - 2, 30)]));
  path(poly(rrect(-30, 22, 30, 56, 2, 5).map((q) => face(q.u, q.v))), "sil");
  path(poly(rrect(-27, 25, 27, 53, 1, 5).map((q) => face(q.u, q.v))), "nf lo");
  for (const z of [32, 39]) for (let i = 0; i < 7; i++) path(poly(rrect(-22 + i * 6.6, z - 2, -18 + i * 6.6, z + 2, 0.6, 3).map((q) => face(q.u, q.v))), "nf lo");
  path(poly(circ(4, 20).map((q) => face(q.u, 47 + q.v * 0.9))), "nf lo");
  // the padded outfield wall
  path(poly([...at(arc(R, 180, 270), 12), ...at(arc(R + 4, 270, 180), 12)]), "sil");
  path(poly([...at(arc(R, 180, 270), 12), ...at(arc(R, 270, 180), 0)]), "sil");
  path(Array.from({ length: 11 }, (_, i) => pol(R, 187.5 + i * 7.5)).map((q) => seg(P(...q, 1.5), P(...q, 10.5))).join(""), "nf lo");
  path(open(at(arc(R - 10, 180, 270), 0)), "nf lo");
  // light masts at the two foul poles
  for (const [x, y, sx, sy] of [[A - 178, A - 2, 0, 1], [A - 2, A - 178, 1, 0]]) {
    path(poly(hull([...at(ring(x, y, 1.6), 0), ...at(ring(x, y, 1.2), 58)])));
    const q = (u, z) => P(x + sx * u, y + sy * u, z);
    path(poly(rrect(-8, 50, 8, 66, 1.5, 4).map((k) => q(k.u, k.v))), "sil");
    for (const u of [-4, 4]) for (const z of [54, 62]) path(poly(circ(2.3, 14).map((k) => q(u + k.u, z + k.v))), "lo");
  }
  // foul lines, the skinned infield, the grass square and the bases
  path(seg(P(H, H, 0), P(A - Math.sqrt(R * R - 400), H, 0)) + seg(P(H, H, 0), P(H, A - Math.sqrt(R * R - 400), 0)), "nf");
  const skin = circ(47, 60).map((q) => [126 + q.u, 126 + q.v]).filter(([x, y]) => x <= 155 && y <= 155 && !(x > 130 && y > 130));
  const k0 = skin.map(([x, y]) => [(Math.atan2(y - 126, x - 126) / DEG - 45 + 360) % 360, x, y]).sort((a, b) => a[0] - b[0]).map((q) => [q[1], q[2]]);
  path(poly(at([[155, 155], ...k0], 0)), "");
  path(poly(at(fillet([[107, 107], [145, 107], [145, 145], [107, 145]], [4, 4, 4, 4], 4), 0)), "nf");
  path(poly(at(ring(H, H, 7), 0)));
  for (const [x, y] of [[103, 103], [148, 103], [103, 148]]) box(x - 2.4, y - 2.4, x + 2.4, y + 2.4, 0, 1.5, 0.5);
  path(poly(at([[H - 2.5, H - 2.5], [H + 2, H - 2.5], [H + 3, H + 3], [H - 2.5, H + 2]], 0)), "nf");
  path(poly(hull([...at(ring(126, 126, 7.5), 0), ...at(ring(126, 126, 4.5), 2.5)])));
  path(poly(at(ring(126, 126, 4.2), 2.5)), "nf lo");

  const shade = mk("g", {}, svg), drops = path("", "nf lo", shade), shadow = path("", "nf dash", shade), spot = path("", "nf", shade);
  // dugouts: a bench pit under a flat roof, one along each line
  const near = mk("g", {}, svg);
  for (const f of [0, 1]) {
    const b = (u0, v0, u1, v1, z0, z1, r) => f ? box(v0, u0, v1, u1, z0, z1, r, near) : box(u0, v0, u1, v1, z0, z1, r, near);
    b(78, 161, 124, 171, 0, 5, 1.5); b(76, 159, 126, 173, 5, 7.5, 1.5);
    for (let i = 0; i < 4; i++) { const u = 84 + i * 11, v = 171; path(seg(f ? P(v, u, 1) : P(u, v, 1), f ? P(v, u, 4.5) : P(u, v, 4.5)), "nf lo", near); }
  }
  const top = mk("g", {}, svg), fly = path("", "nf hi", top), ball = path("", "sil hi", top), seam = path("", "nf lo", top);

  const tx = spring(REST[0]), ty = spring(REST[1]), hz = spring(high);
  let last = "", over = null;
  function draw() {
    const key = [tx.x, ty.x, hz.x].map((v) => v.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const x = tx.x, y = ty.x, d = Math.hypot(x - H, y - H), h = hz.x * (0.45 + 0.55 * d / 140);
    const p = (t) => [H + (x - H) * t, H + (y - H) * t, 3 + 4 * h * t * (1 - t)];
    const ts = Array.from({ length: 41 }, (_, i) => i / 40);
    fly.setAttribute("d", open(ts.map((t) => P(...p(t)))));
    shadow.setAttribute("d", seg(P(H, H, 0), P(x, y, 0)));
    const n = Math.max(3, Math.round(d / 7));
    drops.setAttribute("d", Array.from({ length: n - 1 }, (_, i) => { const q = p((i + 1) / n); return seg(P(q[0], q[1], 0), P(...q)); }).join(""));
    spot.setAttribute("d", poly(at(ring(x, y, 8), 0)) + poly(at(ring(x, y, 4), 0)));
    const [bx, by] = P(...p(0.62)), c = (r, a) => [bx + r * Math.cos(a), by + r * Math.sin(a)];
    ball.setAttribute("d", poly(Array.from({ length: 28 }, (_, i) => c(7.5, i * Math.PI / 14))));
    seam.setAttribute("d", [-1, 1].map((k) => open(Array.from({ length: 9 }, (_, i) => { const v = (i - 4) / 4; return [bx + k * (2.4 + 2.4 * v * v), by + v * 5.6]; }))).join(""));
  }
  const B = register(stage, (dt) => { const a = stepS(tx, dt), b = stepS(ty, dt), c = stepS(hz, dt); draw(); return a || b || c; });
  bag.add(B.unregister);
  function aim() {
    const [x, y] = over ?? REST;
    tx.t = x; ty.t = y; hz.t = high;
    read.textContent = over ? Math.round(Math.hypot(x - H, y - H) * 0.85) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([px, py]) => {
      const [wx, wy] = unproj(C, px, py, 0), x = Math.min(wx, H - 4), y = Math.min(wy, H - 4), d = Math.hypot(x - A, y - A), k = Math.min(1, (R - 10) / d);
      over = [clamp(A + (x - A) * k, 20, H - 4), clamp(A + (y - A) * k, 20, H - 4)];
      aim();
    },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); aim();
  return { set: (v) => { high = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "baseballpark",
  means: "A baseball park: the ball's arc swings from the plate to come down where the pointer asks.",
  rules: [3, 4, 6, 8],
  range: [40, 74, 96],
  tour: [[261, 173], [139, 155], [215, 150], null],
  mount,
});

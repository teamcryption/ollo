/**
 * Korfball post: a tall pole on a weighted foot with the open wicker basket
 * bolted near its top. The pointer is the thrower closing in: the nearer it
 * comes, the further the ball travels along its shot, rising from the floor
 * in front, arcing over the basket and dropping through it, out of the open
 * bottom. At rest the ball is just off the floor, bright. The slider is the
 * reach: how far off the pointer is felt.
 *
 * The pattern: a continuous answer on a spring; the hit is on the ground
 * plane, which never moves. The ball is painted between the basket's back
 * and front walls while it falls through it.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, open, poly, prism, proj, ringAt, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const K = [17, -17], KR = 11, KZ0 = 104, KZ1 = 114, TOP = 122, BR = 6.5, S0 = [22, 46], APEX = 146, EXIT = 84, REST = 0.03;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = 110 * value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-18, -18, 0], [18, 18, 0], [S0[0] - 9, S0[1] + 9, 0], [S0[0] + 9, S0[1] + 9, 0], [K[0] + KR, K[1] - KR, APEX + BR + 2]], 200, 160);
  const P = proj(C), front = facing(C);
  const o = P(0, 0, 0), cx = [P(1, 0, 0), P(0, 1, 0), P(0, 0, 1)].map((q) => [q[0] - o[0], q[1] - o[1]]);
  let V = nrm(cross([cx[0][0], cx[1][0], cx[2][0]], [cx[0][1], cx[1][1], cx[2][1]])); if (V[2] < 0) V = V.map((x) => -x);
  const [u, w] = (() => { let a = nrm(cross(V, [0, 0, 1])); return [a, cross(a, V)]; })();
  const sphere = (c) => poly(Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + BR * (Math.cos(t) * u[j] + Math.sin(t) * w[j]))); }));

  const g = mk("g", {}, svg);
  const landing = mk("path", { class: "dash nf" }, g);
  landing.setAttribute("d", poly(ringAt(P, disc(S0[0], S0[1], BR + 2), 0)));
  put(solid(g), prism(P, front, disc(0, 0, 16), disc(0, 0, 14), 0, 4));
  put(solid(g), prism(P, front, disc(0, 0, 2.6, 20), disc(0, 0, 1.8, 20), 4, TOP));
  const bar = [[0, 0], [K[0] * 0.6, K[1] * 0.6]].flatMap(([x, y]) => ringAt(P, disc(x, y, 2, 12), KZ0 + 4).concat(ringAt(P, disc(x, y, 2, 12), KZ0 + 8)));
  mk("path", { class: "sil", d: poly(hull(bar)) }, g);
  // the basket: a back wall, the ball when inside, then the front wall
  const ring = disc(K[0], K[1], KR, 48), top = ringAt(P, ring, KZ1), bot = ringAt(P, ring, KZ0);
  mk("path", { class: "sil", d: poly(hull(top.concat(bot))) }, g);
  mk("path", { class: "nf lo", d: poly(top) }, g);
  const inside = mk("g", {}, g);
  const fr = run(ring, front), frontWall = poly(ringAt(P, fr, KZ0).concat(ringAt(P, fr, KZ1).reverse()));
  const fw = mk("g", {}, g);
  mk("path", { class: "sil", d: frontWall }, fw);
  mk("path", { class: "nf lo", d: [0.33, 0.66].map((k) => open(ringAt(P, fr, lerp(KZ0, KZ1, k)))).join("") }, fw);
  const ball = mk("path", { class: "sil hi" }, g);
  const s = spring(REST);
  let last = NaN, tgt = null;

  function at(v) {
    if (v < 0.6) { const q = v / 0.6; return [lerp(S0[0], K[0], q), lerp(S0[1], K[1], q), lerp(BR, APEX, Math.sin((q * Math.PI) / 2))]; }
    const q = (v - 0.6) / 0.4; return [K[0], K[1], lerp(APEX, EXIT, q * q)];
  }
  function draw() {
    if (s.x === last) return;
    last = s.x;
    const c = at(s.x);
    ball.setAttribute("d", sphere(c));
    if (s.x > 0.6) { if (ball.parentNode !== inside) inside.appendChild(ball); } else if (ball.parentNode !== g) g.appendChild(ball);
  }

  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    let t = 0;
    if (tgt) t = clamp(1 - (Math.hypot(tgt[0], tgt[1]) - 20) / reach, 0, 1);
    s.t = lerp(REST, 1, t);
    read.textContent = tgt && t > 0 ? ((at(s.t)[2] / KZ1) * 3.5).toFixed(1) + " m" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { tgt = unproj(C, p[0], p[1], 0); retarget(); },
    leave: () => { tgt = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { reach = 110 * v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "korfball",
  means: "A korfball post: as the pointer nears, the ball rises from the floor, arcs over the basket and drops through it.",
  rules: [1, 3, 5, 6],
  range: [0.6, 1, 1.5],
  tour: [[175, 290], [205, 268], [191, 258], null],
  mount,
});

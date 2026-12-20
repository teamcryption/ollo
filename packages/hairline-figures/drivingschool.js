/**
 * Driving lesson: a practice yard with a kerb round it, a line of cones, a
 * marked bay at the back and a set of signals, and a small car with a
 * training board on its roof. The pointer's place along the yard is how far
 * the car has gone: it weaves between the cones on a spring, leaving its
 * track behind it, and the cones it has passed lean away. At rest it is
 * rounding the third cone, bright. The slider is how wide it weaves.
 *
 * The pattern: one continuous value (a spring); the hit is on the ground.
 */
const {
  Cam, circ, clamp, facing, fit, fillet, hull, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 150, D = 84, Z = 4, YC = 54, GAP = 36, X0 = 21, N = 4, REST = 102, A0 = 4, A1 = W - 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 1.84);
  fit(C, [[0, 0, 0], [W, 0, 0], [0, D, 0], [W, D, 0], [14, 10, 48]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  const sol = (pts, r = 2) => { const h = hull(pts.map((p) => P(...p))); return poly(fillet(h, h.map(() => r), 3)); };

  block(0, 0, W, D, 0, Z, 12, 2.4);
  // the parking bays along the back, the start line
  let bays = seg(P(50, 8, Z), P(140, 8, Z));
  for (let i = 0; i < 4; i++) bays += seg(P(50 + i * 30, 8, Z), P(50 + i * 30, 25, Z));
  mk("path", { class: "nf", d: bays }, g);
  // the signals: a post with a hooded box of three lamps
  block(10, 8, 18, 16, Z, Z + 2);
  block(13, 11, 15, 13, Z + 2, 30, 0.8, 0.5);
  block(9.5, 8.5, 18.5, 15.5, 26, 47, 1.6, 1);
  mk("path", { class: "nf", d: [31, 36.5, 42].map((z) => poly(circ(2.2, 20).map((q) => P(14 + q.u, 15.5, z + q.v)))).join("") }, g);

  const path = (x) => YC + amp * Math.cos(((x - X0) / GAP) * Math.PI);
  const lane = mk("path", { class: "nf dash" }, g), track = mk("path", { class: "nf sil" }, g);

  const cones = Array.from({ length: N }, (_, k) => {
    const grp = mk("g", {}, g);
    return { x: X0 + k * GAP, grp, foot: solid(grp), body: mk("path", { class: "sil" }, grp), band: mk("path", { class: "nf lo" }, grp) };
  });
  const cg = mk("g", {}, g), body = mk("path", { class: "sil hi" }, cg), wheels = mk("path", {}, cg);
  const cab = mk("path", { class: "sil hi" }, cg), glass = mk("path", { class: "nf lo" }, cg), board = mk("path", { class: "sil" }, cg);
  const pos = spring(REST);
  let last = "";

  function drawCar(x, y, a) {
    const c = Math.cos(a), s = Math.sin(a), m = 0.95, at = (u, v, w) => [x + m * (u * c - v * s), y + m * (u * s + v * c), Z + m * w];
    const b = [], k = [], n = [];
    for (const v of [-1, 1]) {
      for (const [u, w] of [[-17, 3], [-17, 8], [-15.5, 9], [16, 8], [17.5, 6.5], [17.5, 3]]) b.push(at(u, v * 7.6, w));
      for (const [u, w, e] of [[-13, 8.6, 7], [-9, 15.5, 5.8], [3, 15.5, 5.8], [9, 8.4, 7]]) k.push(at(u, v * e, w));
      for (const [u, w] of [[-8, 15.5], [-7.4, 20], [1.4, 20], [2, 15.5]]) n.push(at(u, v * 1.8, w));
    }
    body.setAttribute("d", sol(b)); cab.setAttribute("d", sol(k)); board.setAttribute("d", sol(n, 1));
    const f = (pts) => poly(pts.map((p) => P(...at(...p))));
    glass.setAttribute("d", f([[-10.6, 6.9, 9.4], [-8.4, 6.1, 14.2], [-4, 6.1, 14.2], [-4, 6.9, 9.4]]) + f([[-2, 6.9, 9.4], [-2, 6.1, 14.2], [2.6, 6.1, 14.2], [6.4, 6.9, 9.4]])
      + f([[8, -5.6, 9.4], [8, 5.6, 9.4], [3.9, 4.8, 14.4], [3.9, -4.8, 14.4]]) + seg(P(...at(17.5, -6, 6)), P(...at(17.5, -3, 6))) + seg(P(...at(17.5, 3, 6)), P(...at(17.5, 6, 6))));
    wheels.setAttribute("d", [-10, 10.5].map((u) => f(circ(3.5, 20).map((q) => [u + q.u, 7.7, 3.5 + q.v]))).join(""));
  }
  function drawCone(k, lean) {
    const n = cones[k], [a, i] = rings(n.x - 5.5, YC - 5.5, n.x + 5.5, YC + 5.5, 1.6, 0.9);
    put(n.foot, prism(P, front, a, i, Z, Z + 1.4));
    const ring = (w) => circ(4.2 * (1 - w) + 1 * w, 18).map((q) => P(n.x + q.u + lean[0] * w, YC + q.v + lean[1] * w, Z + 1.4 + 15 * w));
    n.body.setAttribute("d", poly(hull(ring(0).concat(ring(1)))));
    const arc = (w) => open(ring(w).filter((_, j) => { const t = (j / 18) * 2 * Math.PI; return Math.cos(t) + Math.sin(t) > -0.1; }).sort((p, q) => p[0] - q[0]));
    n.band.setAttribute("d", arc(0.36) + arc(0.66));
  }
  function draw() {
    const x = pos.x, key = x.toFixed(2) + "," + amp;
    if (key === last) return;
    last = key;
    const line = (a, b) => { const out = []; for (let i = 0; i <= 60; i++) { const t = a + ((b - a) * i) / 60; out.push(P(t, path(t), Z)); } return open(out); };
    lane.setAttribute("d", x < A1 - 14 ? line(x, A1 - 4) : "");
    track.setAttribute("d", x > A0 + 6 ? line(A0 + 4, x) : "");
    const y = path(x);
    drawCar(x, y, Math.atan((path(x + 1) - path(x - 1)) / 2));
    cones.forEach((n, k) => {
      const near = Math.max(0, 1 - Math.abs(n.x - x) / 22);
      drawCone(k, [0, (y > YC ? -7 : 7) * near]);
    });
    // the car goes before the first cone that stands nearer than it does
    const next = cones.find((n) => n.x + YC > x + y);
    if (next) { if (cg.nextSibling !== next.grp) next.grp.before(cg); } else if (g.lastChild !== cg) g.append(cg);
  }

  const B = register(stage, (dt) => { const m = stepS(pos, dt); draw(); return m; });
  bag.add(B.unregister);
  function leave() { pos.t = REST; read.textContent = "rest"; B.wake(); }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, Z);
    if (x < -14 || x > W + 14 || y < -30 || y > D + 14) return leave();
    pos.t = clamp(x, 22, W - 22);
    read.textContent = Math.round(pos.t / 3) + " m";
    B.wake();
  }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "drivingschool",
  means: "A driving lesson in a practice yard: the car weaves between the cones as far as the pointer, leaving its track behind.",
  rules: [1, 3, 5, 8],
  range: [14, 17, 20],
  tour: [[120, 150], [200, 190], [280, 230], null],
  mount,
});

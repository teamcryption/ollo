/**
 * Heat pump home: a house with its long side cut away, a radiator and a hot
 * water tank downstairs, a bed upstairs, the pump's outdoor unit by the gable
 * and a loop of pipe buried under the lawn. The turf rolls back to the
 * pointer like a carpet and shows the loop's runs. At rest it is part rolled,
 * the roll bright. The slider is how close to the house it can go.
 *
 * The pattern: a continuous follow (one spring), read off the ground plane.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, poly, prism, proj, rings, ringAt, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 106, YL = 42, Y1 = 108, LZ = -4, REST = 84, RUNS = 6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let near = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[0, 0, 0], [X1, 0, 0], [X1, Y1, -12], [0, Y1, -12], [4, 18, 56], [64, 18, 56]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => { const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const ring = (x, y, r, z) => ringAt(P, circ(r, 28).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), z);
  const line = (d, cls = "nf lo") => mk("path", { class: cls, d }, g);
  const qy = (x0, x1, z0, z1, y) => poly([P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)]);
  const qx = (y0, y1, z0, z1, x) => poly([P(x, y0, z0), P(x, y1, z0), P(x, y1, z1), P(x, y0, z1)]);

  // the earth, and the ground the house stands on
  box(g, 0, 0, X1, Y1, -12, LZ, 3, 1.6);
  box(g, 0, 0, X1, YL, LZ, 0, 2, 1.2);

  // the house: floor, back and far walls, downstairs, upper floor, upstairs
  const a = 6, b = 62, c = 6, d = 34, F = 19, E = 41, m = (c + d) / 2;
  box(g, a, c, b, d, 0, 1.5, 0.8, 0.8);
  box(g, a, c, b, c + 2, 1.5, E, 0.6, 0.5);
  box(g, a, c + 2, a + 2, d, 1.5, E, 0.6, 0.5);
  line(qy(13, 34, 23, 33, c + 2) + seg(P(23.5, c + 2, 23), P(23.5, c + 2, 33)));
  line(poly(hull(ring(15, 26, 5, 1.5).concat(ring(15, 26, 5, 15)))), "sil");
  line(poly(ring(15, 26, 4, 15)));
  for (let k = 0; k < 6; k++) box(g, 29 + k * 4, 26, 32.6 + k * 4, 30, 3, 13, 1.2, 0.8);
  box(g, a, c + 2, b, d, F - 1.5, F, 0.6, 0.6);
  box(g, 14, 12, 18, 30, F, F + 10, 1, 0.7);
  box(g, 18, 12, 44, 30, F, F + 5, 1.6, 1);
  box(g, 19, 14, 25, 28, F + 5, F + 7, 1.4, 0.8);
  line(seg(P(30, 12.5, F + 5), P(30, 29.5, F + 5)) + seg(P(30, 30, F + 5), P(30, 30, F + 1)));

  // the near gable wall, its window, and the roof
  const K = 0.62, R = E + (d - m) * K, wall = (x) => [P(x, c, 0), P(x, d, 0), P(x, d, E), P(x, m, R), P(x, c, E)];
  line(poly(hull(wall(b - 2.5).concat(wall(b)))), "sil");
  line(qx(14, 26, 23, 33, b) + seg(P(b, 20, 23), P(b, 20, 33)));
  const ov = 4, ez = E - ov * K, slope = (s) => poly(hull([a - 4, b + 4].flatMap((x) => [P(x, m, R), P(x, m + s * (d - m + ov), ez), P(x, m + s * (d - m + ov), ez + 2.4), P(x, m, R + 2.4)])));
  line(slope(-1), "sil");
  line(slope(1), "sil");
  line([0.25, 0.5, 0.75].map((t) => { const y = lerp(m, d + ov, t), z = lerp(R, ez, t) + 2.4; return seg(P(a - 3, y, z), P(b + 3, y, z)); }).join(""));

  // the outdoor unit: cabinet, fan behind its grille, and the pipe to the wall
  box(g, b, 13, 76, 16, 6, 8.5, 1, 0.6);
  for (const x of [77, 95]) box(g, x, 11, x + 3, 27, 0, 2.5, 0.6, 0.5);
  box(g, 74, 10, 101, 28, 2.5, 25, 2.4, 1.2);
  const fan = (r) => circ(r, 32).map((q) => P(85 + q.u, 28, 14 + q.v));
  line(poly(fan(8.6)), "nf");
  let bl = poly(fan(2));
  for (let k = 0; k < 6; k++) { const t = k * Math.PI / 3 + 0.3, u = (r, s) => P(85 + r * Math.cos(t + s), 28, 14 + r * Math.sin(t + s)); bl += seg(u(2, 0), u(7.4, 0.35)); }
  line(bl + [8, 10.5, 13].map((z) => seg(P(101, 13, z), P(101, 25, z))).join(""));

  // the loop: one pipe, there and back across the bed
  const gap = (Y1 - YL - 14) / (RUNS - 1), xa = 14, xb = X1 - 14, mid = [];
  for (let k = 0; k < RUNS; k++) {
    const y = YL + 7 + k * gap, s = k % 2 ? 1 : -1, ea = s < 0 ? xa : xb;
    mid.push([xa + xb - ea, y, s, 0], [ea, y, s, 0]);
    if (k < RUNS - 1) for (let i = 1; i < 10; i++) { const t = -Math.PI / 2 + i * Math.PI / 10; mid.push([ea + s * gap / 2 * Math.cos(t), y + gap / 2 + gap / 2 * Math.sin(t), -s * Math.sin(t), Math.cos(t)]); }
  }
  const side = (o) => mid.map(([x, y, u, v]) => P(x - v * o, y + u * o, LZ + 1));
  line(poly(side(1.7).concat(side(-1.7).reverse())), "");

  // the lawn: the part still down, then the roll
  const lawn = solid(g), roll = mk("path", { class: "sil hi" }, g), coil = mk("path", { class: "nf" }, g);
  const sp = spring(REST);
  let last = NaN;
  function draw(y) {
    if (y === last) return;
    last = y;
    const [o, i] = rings(0, YL, X1, y, 0.8, 0.8), r = 2 + Math.sqrt(Math.max(0, Y1 - y) * 1.5);
    put(lawn, prism(P, front, o, i, LZ, 0));
    const tip = (x) => circ(r, 36).map((s) => P(x, y + s.u, LZ + r + s.v));
    roll.setAttribute("d", poly(hull(tip(0).concat(tip(X1)))));
    let sw = "";
    const turns = Math.max(1, r / 3.6), n = Math.round(turns * 20);
    for (let k = 0; k <= n; k++) {
      const t = k / n, q = 1 + (r - 1) * t, u = -Math.PI / 2 - (1 - t) * turns * 2 * Math.PI, p = P(X1, y + q * Math.cos(u), LZ + r + q * Math.sin(u));
      sw += (k ? "L" : "M") + p[0].toFixed(2) + " " + p[1].toFixed(2);
    }
    coil.setAttribute("d", sw);
  }
  const B = register(stage, (dt) => { const mv = stepS(sp, dt); draw(clamp(sp.x, YL + 2, Y1 - 1)); return mv; });
  bag.add(B.unregister);

  function aim(p) {
    const q = p && unproj(C, p[0], p[1], 0), on = q && q[0] > -25 && q[0] < X1 + 25 && q[1] > -45 && q[1] < Y1 + 25;
    sp.t = on ? clamp(q[1], near, Y1 - 4) : REST;
    read.textContent = on ? Math.round((Y1 - sp.t) / (Y1 - YL) * 120) + " m" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { near = v; }, destroy: bag.dispose };
}

hairline({
  name: "heatpumphouse",
  means: "A cutaway home with its heat pump outside: the lawn rolls back to the pointer and shows the buried loop of pipe.",
  rules: [1, 3, 5, 6],
  range: [50, 53, 66],
  tour: [[130, 200], [180, 200], [220, 240], null],
  mount,
});

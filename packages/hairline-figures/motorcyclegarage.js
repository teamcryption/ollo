/**
 * Motorcycle garage: a roller shutter on one wall, two spare tyres and a tool
 * chest along the other, and a motorbike strapped on a scissor lift. The
 * pointer's height is the table's height: the scissors close up under it and
 * the bike rises. At rest the table stands a little off the floor, its edge
 * bright. The slider is how high the lift may go.
 *
 * The pattern: one continuous lift (a spring); the hit is the pointer's height
 * on the screen, which nothing moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

/** The room's camera and its few builders: boxes, rounds, tubes, wheels, marks on a wall or a top. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const path = (p, pts, cls) => line(p, open(pts.map((q) => P(...q))), cls);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const disc = (x, y, r) => circ(r, 36).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 16).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const tube = (p, pts, r, cls = "sil") => line(p, poly(hull(pts.flatMap((a, k) => ball(a, r[k] ?? r)))), cls);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  // a circle standing in a wall's plane: "x" faces +x, "y" faces +y
  const loop = (ax, x, y, z, r) => circ(r, 40).map((q) => (ax === "x" ? P(x, y + q.u, z + q.v) : P(x + q.u, y, z + q.v)));
  // a tyre on its rim, its near face w in front of (x, y, z)
  const wheel = (p, ax, x, y, z, R, w, rim = 0.6) => {
    const n = ax === "x" ? [x + w, y, z] : [x, y + w, z];
    line(p, poly(hull(loop(ax, x, y, z, R).concat(loop(ax, ...n, R)))), "sil");
    line(p, poly(loop(ax, ...n, R - 0.9)));
    line(p, poly(loop(ax, ...n, R * rim)), "");
    return n;
  };
  // a profile pushed along y, convex
  const slabY = (p, pts, y0, y1, cls = "sil") => line(p, poly(hull(pts.flatMap(([x, z]) => [P(x, y0, z), P(x, y1, z)]))), cls);
  const shift = (el, dx, dy, dz) => { const a = P(0, 0, 0), b = P(dx, dy, dz); el.setAttribute("transform", `translate(${(b[0] - a[0]).toFixed(2)} ${(b[1] - a[1]).toFixed(2)})`); };
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { C, P, front, g, line, path, box, cyl, tube, fy, fx, loop, wheel, slabY, shift };
}

const X0 = 22, X1 = 100, Y0 = 45, Y1 = 69, YC = 57, LOW = 9, FULL = 30;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, front, g, line, path, box, cyl, tube, fx, fy, loop, wheel, slabY, shift } = kit(svg, 1.8, 114, 98, 84);
  let reach = value;

  // the roller shutter: its drum, its slats, its handle
  line(g, fx(0, 22, 0, 90, 62, 0.6), "");
  for (let z = 7; z < 60; z += 7) path(g, [[0, 23, z], [0, 89, z]]);
  box(g, 0, 19, 9, 93, 62, 72, 2.4, 1);
  box(g, 0, 50, 2, 62, 8.6, 11, 0.6, 0.4);
  // the tool chest, drawers to the room, a can on top
  for (const x of [13, 37]) cyl(g, x, 14, 1.8, 0, 4, 0);
  box(g, 9, 1, 41, 18, 4, 32, 1.4);
  for (const [z0, z1] of [[6, 14], [15.5, 21], [22.5, 26], [27.5, 31]]) { line(g, fy(18, 11, z0, 39, z1, 0.7), ""); path(g, [[18, 18, z1 - 1.6], [32, 18, z1 - 1.6]]); }
  box(g, 12, 3, 38, 15, 32, 41, 1.4); line(g, fy(15, 14, 34, 36, 39, 0.7)); tube(g, [[21, 9, 44], [29, 9, 44]], 0.9);
  // spare tyres on pegs, and a row of spanners
  for (const x of [62, 90]) wheel(g, "y", x, 0, 60, 13, 6, 0.6);
  for (let k = 0; k < 5; k++) { const x = 16 + k * 5; line(g, fy(0, x - 0.8, 60 + k * 1.2, x + 0.8, 74, 0.7), ""); line(g, poly(loop("y", x, 0, 59 + k * 1.2, 1.8)), ""); }
  // a worn tyre lying by the shutter
  for (const z of [0, 5.4]) { cyl(g, 14, 84, 10, z, z + 5, 1); line(g, poly(circ(5.4, 32).map((q) => P(14 + q.u, 84 + q.v, z + 5))), ""); }

  // the lift: base, two pairs of scissor arms, table
  box(g, X0 + 6, Y0 + 1, X1 - 6, Y1 - 1, 0, 3, 1.6);
  const arms = [Y0 + 4, Y1 - 3].map((y) => ({ y, a: line(g, "", "sil"), b: line(g, "", "sil"), pin: line(g, "") }));
  const up = mk("g", {}, g);
  const table = box(up, X0, Y0, X1, Y1, 0, 3.6, 2);
  table.sil.classList.add("hi");
  for (const y of [Y0 + 6, Y1 - 6]) path(up, [[X0 + 4, y, 3.6], [X1 - 4, y, 3.6]]);
  // the bike, its nose to +x: far bar and leg, wheels, engine, tank, seat, near leg and bar
  const Z = 3.6, b = (x, z, y = YC) => [x, y, z + Z], RX = 39, FX = 86, R = 12.4;
  tube(up, [b(75, 40, YC - 11), b(77, 38, YC)], 1.1); tube(up, [b(75.4, 40, YC - 12), b(76, 39.6, YC - 7)], 1.7);
  tube(up, [b(FX, R, YC - 4), b(77, 37, YC - 4)], 1.5);
  for (const [x, w] of [[RX, 7], [FX, 5]]) {
    wheel(up, "y", x, YC - w / 2, Z + R, R, w, 0.66);
    line(up, poly(loop("y", x, YC + w / 2, Z + R, 4.6)), ""); line(up, poly(loop("y", x, YC + w / 2, Z + R, 1.4)));
    for (let k = 0; k < 5; k++) { const c = Math.cos(k * 1.2566 + 0.3), s = Math.sin(k * 1.2566 + 0.3); path(up, [b(x + 4.6 * c, R + 4.6 * s, YC + w / 2), b(x + 8 * c, R + 8 * s, YC + w / 2)]); }
  }
  tube(up, [b(RX, R, YC + 5), b(57, 13, YC + 5)], [1.5, 2]);
  slabY(up, [[31, 28], [33, 33], [45, 31], [60, 30], [58, 24], [44, 24]].map(([x, z]) => [x, z + Z]), YC - 3, YC + 3);
  tube(up, [b(45, 27, YC + 4), b(42, 15, YC + 5)], 1.5);
  tube(up, [b(74, 33, YC + 2), b(70, 12, YC + 4)], 1.4);
  slabY(up, [[52, 9], [54, 6], [68, 6], [71, 10], [70, 18], [56, 18]].map(([x, z]) => [x, z + Z]), YC - 5, YC + 5);
  line(up, poly(loop("y", 59, YC + 5, Z + 11.4, 4)), "");
  slabY(up, [[60, 17], [70, 17], [73, 27], [64, 27]].map(([x, z]) => [x, z + Z]), YC - 4, YC + 4);
  for (const z of [19.5, 22, 24.5]) path(up, [b(62, z, YC + 4), b(71, z, YC + 4)]);
  tube(up, [b(70, 14, YC + 6), b(66, 6, YC + 6.4)], 1.4); tube(up, [b(66, 6, YC + 6.4), b(50, 7, YC + 6.4), b(30, 13, YC + 7)], [1.4, 1.7, 2.6]);
  tube(up, [b(59, 30, YC), b(70, 33, YC), b(76, 33, YC)], [4, 6, 3.6]); path(up, [b(58, 29, YC + 4.6), b(68, 31, YC + 6), b(77, 32, YC + 4)]);
  tube(up, [b(33, 32, YC), b(44, 31.4, YC), b(57, 33, YC)], [1.8, 2.6, 2.4]);
  tube(up, [b(FX, R, YC + 4), b(77, 37, YC + 4)], 1.5); tube(up, [b(82.4, 24.4, YC + 4), b(77, 37, YC + 4)], 2);
  tube(up, [b(83, 35, YC)], 4.6); line(up, poly(loop("x", 86.2, YC, Z + 35, 3.4)), "");
  tube(up, [b(77, 39, YC), b(74, 41, YC + 11)], 1.1); tube(up, [b(74.4, 40.8, YC + 7), b(73.6, 41.2, YC + 13)], 1.7);

  // a fuel can in the near corner
  box(g, 99, 82, 110, 89, 0, 11, 1.8); tube(g, [[102, 85.5, 13.6], [107, 85.5, 13.6]], 0.8);

  const h = spring(LOW);
  let last = NaN;
  function draw() {
    if (h.x === last) return;
    const z = last = h.x, mid = 61, dx = Math.sqrt(Math.max(0, 31 * 31 - ((z - 2) / 2) ** 2));
    shift(up, 0, 0, z);
    for (const a of arms) {
      const end = (s, t) => [mid + s * dx, a.y, t ? z - 0.8 : 3.4], cap = (p, q) => poly(hull([p, q].flatMap((e) => { const c = P(...e); return circ(2.6, 12).map((o) => [c[0] + o.u, c[1] + o.v]); })));
      a.a.setAttribute("d", cap(end(-1, 1), end(1, 0))); a.b.setAttribute("d", cap(end(-1, 0), end(1, 1)));
      a.pin.setAttribute("d", poly(loop("y", mid, a.y, (z + 2.6) / 2, 1)));
    }
  }
  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);
  const base = P(61, YC, 0)[1];
  function aim(p) {
    h.t = p ? LOW + clamp((base + 10 - p[1]) / 80, 0.2, 1) * FULL * reach : LOW;
    read.textContent = p ? Math.round(h.t * 3) + " cm" : "rest";
    B.wake();
  }
  draw(); aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "motorcyclegarage",
  means: "A motorcycle garage: the pointer's height raises the scissor lift, and the bike on it, off the workshop floor.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.9, 1],
  tour: [[200, 200], [210, 170], [200, 140], null],
  mount,
});

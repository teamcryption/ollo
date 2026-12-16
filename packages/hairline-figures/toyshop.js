/**
 * Toy shop: two walls of toys, and a big teddy on a round stand in the middle
 * with a toy railway laid round it. The pointer calls the train: the engine
 * takes the shorter way round the loop to the place nearest the pointer, its
 * three wagons after it, behind the bear and out again. At rest the train is
 * coming round the front, the engine bright. The slider is how quickly it runs.
 *
 * The pattern: one spring on an angle; the hit is the angle on the floor's
 * plane, and the paint order follows the cars round the bear.
 */
const {
  Cam, circ, disposer, facing, fillet, fit, hull, mk, open, pointer,
  poly, prism, proj, put, register, ringAt, rings, rrect, seg, solid,
  spring, stepS, unproj,
} = HL;

const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
/** A ring turned by a about the origin, then stood at (cx, cy). */
const spin = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

/** The room: a slab and two back walls, and its few builders, all rounded and all opaque. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const wire = (p, pts, cls) => line(p, open(pts.map((q) => P(...q))), cls);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, (x1 - x0) * 0.3, (y1 - y0) * 0.3));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  // a soft solid: the hull of balls [x, y, z, r]
  const soft = (balls) => poly(hull(balls.flatMap(([x, y, z, r]) => { const c = P(x, y, z); return circ(r * S, 28).map((q) => [c[0] + q.u, c[1] + q.v]); })));
  const loaf = (p, balls, cls = "sil") => line(p, soft(balls), cls);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { C, P, front, g, line, wire, box, cyl, soft, loaf, fy, fx };
}
const X = 60, Y = 60, R = 37, REST = 1.42, GAP = 0.425;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, front, g, line, wire, box, cyl, loaf, fy, fx } = kit(svg, 1.84, 106, 106, 80);

  // the toy cabinet on the left wall: four cubbies
  box(g, 0, 22, 12, 88, 0, 54, 1.4);
  const ball = (p, x, y, z, r) => {
    loaf(p, [[x, y, z, r]]);
    wire(p, Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return [x - r * 0.68 * Math.cos(a), y + r * 0.68 * Math.cos(a), z + r * 0.35 * Math.sin(a)]; }));
  };
  for (const y of [25, 56.5]) for (const z of [4, 29]) line(g, fx(12, y, z, y + 28.5, z + 21, 1.4), "");
  box(g, 5, 30, 12, 38, 29, 37, 1); box(g, 5, 39, 12, 47, 29, 37, 1); box(g, 5, 34.5, 12, 42.5, 37, 45, 1);
  ball(g, 11, 71, 37, 7.6);
  ball(g, 11, 40, 12, 7.6);
  for (const [k, r] of [[0, 8], [1, 6.6], [2, 5.2], [3, 3.8]]) loaf(g, [[11, 71 - r + 2, 6.4 + k * 4, 2], [11, 71 + r - 2, 6.4 + k * 4, 2]]);
  // a tin robot on top
  box(g, 3, 64, 10, 76, 54, 64, 1.6); box(g, 4, 66, 9, 74, 64, 71, 1.6);
  line(g, fx(10, 66.5, 57, 73.5, 61.5, 1)); line(g, fx(9, 67.5, 66.5, 69.3, 68.5, 0.9)); line(g, fx(9, 70.7, 66.5, 72.5, 68.5, 0.9));
  wire(g, [[6.5, 70, 71], [6.5, 70, 75]], "nf sil");
  // a wall shelf with a drum, a rocket and stacked rings
  box(g, 30, 0, 100, 10, 38, 40, 1);
  cyl(g, 42, 5, 4.8, 40, 49);
  const cone = (p, x, y, r, z0, z1) => line(p, poly(hull(ringAt(P, disc(x, y, r), z0).concat(ringAt(P, disc(x, y, 0.6), z1)))), "sil");
  box(g, 63, 3.5, 75, 6.5, 40, 46, 0.6); cyl(g, 69, 5, 4, 40, 55); cone(g, 69, 5, 4.2, 55, 64);
  for (const [k, r] of [[0, 5], [1, 4], [2, 3]]) cyl(g, 88, 5, r, 40 + k * 3.4, 43.4 + k * 3.4, 0.8);
  // boxed games below it
  box(g, 78, 0, 102, 12, 0, 8); box(g, 81, 0, 100, 11, 8, 15); box(g, 84, 0, 98, 10, 15, 21);
  // bunting
  const sag = (x) => 73 - 5 * Math.sin(((x - 6) / 96) * Math.PI);
  wire(g, Array.from({ length: 25 }, (_, i) => [6 + i * 4, 0, sag(6 + i * 4)]));
  for (let x = 12; x < 100; x += 15) line(g, poly(fillet([P(x, 0, sag(x)), P(x + 9, 0, sag(x + 9)), P(x + 4.5, 0, sag(x + 4.5) - 9)], [0.8, 0.8, 1.2], 3)), "");

  // the railway
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); wire(g, [[X + 32 * c, Y + 32 * s, 0], [X + 42 * c, Y + 42 * s, 0]]); }
  for (const r of [34, 40]) line(g, poly(ringAt(P, disc(X, Y, r, 72), 0)), "nf");

  // the bear: f units toward the viewer, s units to the side
  const bear = mk("g", {}, g), q = Math.SQRT1_2, at = (f, s, z, r) => [X + (f + s) * q, Y + (f - s) * q, z, r];
  cyl(bear, X, Y, 23, 0, 5, 1.4);
  for (const s of [-1, 1]) { loaf(bear, [at(-2, s * 8, 51, 4.2)]); loaf(bear, [at(-1, s * 8, 51, 2.2)], "nf lo"); }
  loaf(bear, [at(0, 0, 17, 12), at(0, 0, 25, 9.5)]);
  loaf(bear, [at(3, 0, 17, 7.6)], "nf lo");
  for (const s of [-1, 1]) loaf(bear, [at(2, s * 10, 27, 3.8), at(7, s * 15, 17, 4)]);
  for (const s of [-1, 1]) { loaf(bear, [at(4, s * 8, 10, 5), at(14, s * 11, 11, 5.4)]); loaf(bear, [at(14, s * 11, 11, 3.2)], "nf lo"); }
  loaf(bear, [at(0, -2.5, 42, 10), at(0, 2.5, 42, 10)]);
  loaf(bear, [at(6, 0, 41, 4.6)], "");
  loaf(bear, [at(8, 0, 43.6, 1.4)], "dot m");
  for (const s of [-1, 1]) loaf(bear, [at(6, s * 5, 47, 0.9)], "dot m");
  // the bow
  for (const s of [-1, 1]) loaf(bear, [at(9, s * 0.8, 32.6, 0.8), at(9, s * 5.4, 32.6, 2.5)]);
  loaf(bear, [at(9, 0, 32.6, 1.5)]);

  // the train: an engine and three wagons, each built along its own x
  const part = (p, x0, y0, x1, y1, z0, z1, r) => ({ s: solid(p), ring: rings(x0, y0, x1, y1, r, 0.8), z0, z1 });
  const cars = [0, 1, 2, 3].map((k) => {
    const p = mk("g", {}, g), parts = [part(p, -7, -4.4, 7, 4.4, 2, 5, 1.4)];
    parts.push(k ? part(p, -6, -4.2, 6, 4.2, 5, 10, 1.2) : part(p, -7, -4.6, -0.5, 4.6, 5, 16, 1.2));
    if (!k) parts.push(part(p, -0.5, -3.4, 7, 3.4, 5, 11.5, 2.6), part(p, 2.6, -1.6, 5.8, 1.6, 11.5, 17, 1.5));
    const wheels = line(p, "", ""), load = k ? line(p, "", "sil") : null;
    return { k, p, parts, wheels, load };
  });
  cars[0].parts.forEach((b) => b.s.sil.classList.add("hi"));
  const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) }), th = spring(REST, opt(value)), turn = Math.PI * 2;
  let last = NaN, order = "";

  function draw() {
    if (th.x === last) return;
    last = th.x;
    for (const c of cars) {
      const t = th.x - c.k * GAP, cx = X + R * Math.cos(t), cy = Y + R * Math.sin(t), a = t + Math.PI / 2;
      c.depth = cx + cy;
      for (const b of c.parts) put(b.s, prism(P, front, spin(b.ring[0], a, cx, cy), spin(b.ring[1], a, cx, cy), b.z0, b.z1));
      const side = Math.cos(a) - Math.sin(a) > 0 ? 4.4 : -4.4;
      const w = (x) => poly(spin(circ(2.3, 18).map((n) => ({ u: x + n.u, v: side, nu: 0, nv: n.v })), a, cx, cy).map((o, i) => P(o.u, o.v, 2.4 + 2.3 * Math.sin((i / 18) * turn))));
      c.wheels.setAttribute("d", w(-4) + w(4));
      if (c.load) { const [o, v] = P(cx, cy, 12); c.load.setAttribute("d", poly(circ(6.2, 24).map((n) => [o + n.u, v + n.v]))); }
      // the cab stands before the boiler when the engine runs away from the viewer
      if (!c.k) { const [, cab, boiler, pipe] = c.parts; if (Math.cos(a) + Math.sin(a) > 0) cab.s.g.after(boiler.s.g, pipe.s.g); else pipe.s.g.after(cab.s.g); }
    }
    const row = [...cars, { p: bear, k: "b", depth: X + Y }].sort((a, b) => a.depth - b.depth), key = row.map((c) => c.k).join("");
    if (key !== order) { order = key; g.append(...row.map((c) => c.p)); }
  }
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function call(p) {
    const o = p && unproj(C, p[0], p[1], 0), to = !o ? REST : Math.hypot(o[0] - X, o[1] - Y) > 3 ? Math.atan2(o[1] - Y, o[0] - X) : th.t;
    th.t += to - th.t - turn * Math.round((to - th.t) / turn);
    read.textContent = p ? Math.round((((th.t - REST) % turn) + turn) % turn * R) + " cm" : "rest";
    B.wake();
  }
  call(null);
  bag.add(pointer(stage, { move: call, leave: () => call(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { Object.assign(th, opt(v)); }, destroy: bag.dispose };
}

hairline({
  name: "toyshop",
  means: "A toy shop cut open: the toy train runs round the big teddy bear to the place the pointer calls it.",
  rules: [1, 5, 6, 8],
  range: [0.4, 0.8, 1.5],
  tour: [[110, 200], [200, 130], [290, 200], null],
  mount,
});

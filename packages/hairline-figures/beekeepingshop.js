/**
 * Farm shop: a small barn with a broken-backed roof and a loft hatch, a split
 * half door between two shuttered windows, and a produce table, crates and a
 * blank chalk board out front. The pointer opens up the shop: the leaves at
 * the opening nearest it swing widest, the others less with distance, and the
 * table rolls along to it. At rest the upper half of the door stands open, bright. The slider is how far the
 * opening spreads.
 *
 * The pattern: a falloff along a row (terrain), a spring per leaf; the hit is
 * the pointer's x along the shop front, which never moves.
 */
const {
  Cam, circ, clamp, disposer, facing, fillet, fit, hull, lerp, mk, open, pointer, poly, prism, proj, put,
  register, rings, seg, solid, spring, stepS, tdone, tset, tval, tween, unproj,
} = HL;

/** The camera and a few builders: boxes, rounds, flat marks, and a convex profile pushed along x. */
function kit(svg, S, pts, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, pts, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), W = (q) => P(q[0], q[1], q[2]);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.7) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.7, n = 24) => {
    const s = solid(p), at = (R) => circ(R, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
    put(s, prism(P, front, at(r), b ? at(r - b) : null, z0, z1));
    return s;
  };
  const soft = (ps, r = 1.6) => poly(fillet(ps, Array(ps.length).fill(r), 3));
  const flat = (p, ps, cls = "lo", r = 1.2) => line(p, soft(ps.map(W), r), cls);
  const edge = (p, ps, cls = "nf lo") => line(p, open(ps.map(W)), cls);
  const fy = (p, y, x0, z0, x1, z1, cls = "lo") => flat(p, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], cls);
  const fx = (p, x, y0, z0, y1, z1, cls = "lo") => flat(p, [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], cls);
  const wheel = (p, x, y, z, r, cls = "") => {
    line(p, poly(circ(r, 24).map((q) => P(x, y + q.u, z + q.v))), cls);
    line(p, poly(circ(r * 0.45, 16).map((q) => P(x, y + q.u, z + q.v))));
  };
  // a convex profile [y, z], listed up the back and down the nose, from x0 to x1
  const ext = (prof, x0, x1) => {
    const n = prof.length, vis = prof.map((a, i) => { const b = prof[(i + 1) % n]; return -(b[1] - a[1]) * 0.612 + (b[0] - a[0]) * 0.5 > 1.6; });
    let cr = "";
    prof.forEach((a, i) => {
      const b = prof[(i + 1) % n];
      if (vis[i]) cr += seg(P(x1, ...a), P(x1, ...b));
      if (vis[i] && vis[(i + n - 1) % n]) cr += seg(P(x0, ...a), P(x1, ...a));
    });
    return { sil: soft(hull(prof.flatMap((a) => [P(x0, ...a), P(x1, ...a)]))), crease: cr };
  };
  return { C, P, front, g, line, box, cyl, soft, flat, edge, fy, fx, wheel, ext };
}

const D = 44, MAX = { door: 118, shut: 165 };
const OPEN = [{ c: 18.5, n: "window" }, { c: 43, n: "door" }, { c: 66.5, n: "window" }];
// hinge x, way the leaf runs when shut, width, foot, head, opening, rest angle
const LEAVES = [
  [9, 1, 9.5, 10, 32, 0, 60], [28, -1, 9.5, 10, 32, 0, 84],
  [34, 1, 18, 0.6, 15.6, 1, 14], [34, 1, 18, 16.2, 32, 1, 62],
  [57, 1, 9.5, 10, 32, 2, 40], [76, -1, 9.5, 10, 32, 2, 66],
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const { C, P, g, line, box, soft, flat, edge, fy, fx } = kit(svg, 1.98, [[-8, 88, -4], [96, -10, -4], [96, 88, -4], [-8, -10, -4], [42, -4, 64]]);
  box(g, -8, -10, 96, 88, -4, 0, 5, 1.6);

  // walls, then the roof shell over them: both broken slopes, with a real edge to the gable
  flat(g, [[82, 0, 0], [82, D, 0], [82, D, 34], [82, 0, 34]], "", 1);
  flat(g, [[2, D, 0], [82, D, 0], [82, D, 32], [74, D, 47], [42, D, 60], [10, D, 47], [2, D, 32]], "sil", 1);
  for (const x of [5, 79]) edge(g, [[x, D, 1], [x, D, 33]]);
  fx(g, 82, 12, 12, 32, 26); edge(g, [[82, 22, 12], [82, 22, 26]]); edge(g, [[82, 12, 19], [82, 32, 19]]);
  const R = [[-2, 29], [8, 49], [42, 63], [76, 49], [86, 29]], I = [[1.4, 29], [10.4, 46.4], [42, 59.4], [73.6, 46.4], [82.6, 29]], F = D + 5, B = -4;
  line(g, soft([...R.map((q) => P(q[0], F, q[1])), ...I.slice().reverse().map((q) => P(q[0], F, q[1]))]), "sil");
  line(g, soft([R[1], R[2], R[3], R[4]].map((q) => P(q[0], F, q[1])).concat([R[4], R[3], R[2], R[1]].map((q) => P(q[0], B, q[1])))), "sil");
  for (const k of [2, 3]) edge(g, [[R[k][0], F - 1, R[k][1]], [R[k][0], B + 1, R[k][1]]]);
  for (const y of [8, 22, 36]) edge(g, [[43, y, 62.6], [76, y, 49], [85.6, y, 30]]);
  // the loft hatch under its hoist beam
  fy(g, D, 35, 38, 49, 52, ""); edge(g, [[35, D, 38], [49, D, 52]]); edge(g, [[49, D, 38], [35, D, 52]]);

  // the openings: dark inside, with a far jamb and a shelf of jars
  for (const [x0, x1, z0] of [[9, 28, 10], [34, 52, 0], [57, 76, 10]]) {
    fy(g, D, x0, z0, x1, 32, "");
    edge(g, [[x0 + 2.4, D, 32], [x0 + 2.4, D, z0 + 2], [x1, D, z0 + 2]]);
    if (z0) edge(g, [[x0 + 2.4, D, 21], [x1, D, 21]]);
  }
  const hang = mk("g", {}, g);
  const leaves = LEAVES.map(([hx, s, w, z0, z1, o, rest]) => ({ hx, s, w, z0, z1, o, rest, el: solid(hang), sp: spring(rest), drawn: NaN }));
  function draw(f) {
    const a = (f.sp.x * Math.PI) / 180;
    if (Math.abs(f.sp.x - f.drawn) < 0.02) return;
    f.drawn = f.sp.x;
    const dx = f.s * Math.cos(a), dy = Math.sin(a);
    let nx = -dy, ny = dx; if (nx + ny < 0) { nx = -nx; ny = -ny; }
    const at = (u, t, z) => P(f.hx + dx * u + nx * t, D + 0.8 + dy * u + ny * t, z), T = 1.3, w = f.w;
    const ps = []; for (const z of [f.z0, f.z1]) for (const u of [0, w]) for (const t of [0, T]) ps.push(at(u, t, z));
    f.el.sil.setAttribute("d", soft(hull(ps), 1));
    f.el.cr.setAttribute("d", seg(at(1, T, f.z0 + 2.6), at(w - 1, T, f.z0 + 2.6)) + seg(at(1, T, f.z1 - 2.6), at(w - 1, T, f.z1 - 2.6)) + seg(at(1, T, f.z0 + 2.6), at(w - 1, T, f.z1 - 2.6)));
  }

  // crates along the side wall, the produce table on its castors, the blank board at the corner
  const round = (p, x, y, z, r) => { const c = P(x, y, z + r); line(p, poly(circ(r * C.S, 20).map((q) => [c[0] + q.u, c[1] + q.v])), ""); };
  for (const y of [0, 20]) {
    box(g, 84, y, 94, y + 16, 0, 8, 0.8);
    edge(g, [[94, y + 1, 4], [94, y + 15, 4]]); edge(g, [[85, y + 16, 4], [93, y + 16, 4]]);
    for (const [i, j] of [[3, 4], [3, 11.6], [7, 4], [7, 11.6]]) round(g, 84 + i, y + j, 6.4, 2.4);
  }
  const cart = mk("g", {}, g), TW = 37;
  for (const [x, y] of [[2, 62], [TW - 4, 62], [2, 78], [TW - 4, 78]]) { const c = P(x + 1.2, y + 1.2, 1.5); line(cart, poly(circ(2.6, 14).map((q) => [c[0] + q.u, c[1] + q.v])), ""); box(cart, x, y, x + 2.4, y + 2.4, 2, 10, 0.5, 0.3); }
  box(cart, 0, 60, TW, 83, 10, 13, 1.2);
  for (const x of [12, 25]) edge(cart, [[x, 61, 13], [x, 82, 13]]);
  for (const [x, y, r] of [[5.6, 66, 3.6], [18.4, 65, 3], [31, 66, 4], [5.6, 76, 3.6], [18.4, 71, 3], [18.4, 77.4, 3], [31, 76, 4]]) round(cart, x, y, 13, r);
  flat(g, [[78, 68, 0], [90, 68, 0], [90, 73, 18], [78, 73, 18]], "sil");
  flat(g, [[78, 80, 0], [91, 80, 0], [91, 74, 20], [78, 74, 20]], "sil"); flat(g, [[80, 79, 4], [89, 79, 4], [89, 75, 17.6], [80, 75, 17.6]], "lo");
  const HOME = 1, roll = spring(HOME);

  let rolled = "";
  const loop = register(stage, (dt) => {
    let m = stepS(roll, dt);
    const o = P(0, 0, 0), q = P(roll.x, 0, 0), tr = `translate(${(q[0] - o[0]).toFixed(2)} ${(q[1] - o[1]).toFixed(2)})`;
    if (tr !== rolled) { rolled = tr; cart.setAttribute("transform", tr); }
    for (const f of leaves) { if (stepS(f.sp, dt)) m = true; draw(f); }
    return m;
  });
  bag.add(loop.unregister);

  let at = null;
  function retarget() {
    let near = -1;
    if (at != null) near = OPEN.reduce((b, o, i) => (Math.abs(o.c - at) < Math.abs(OPEN[b].c - at) ? i : b), 0);
    for (const f of leaves) {
      const d = at == null ? 0 : Math.max(0, Math.abs(OPEN[f.o].c - at) - 6), k = clamp(1 - d / reach, 0, 1);
      f.sp.t = at == null ? f.rest : lerp(4, f.o === 1 ? MAX.door : MAX.shut, k);
      f.el.sil.classList.toggle("hi", near < 0 ? f === leaves[3] : f.o === near);
    }
    roll.t = at == null ? HOME : clamp(at - TW / 2, HOME, 39);
    read.textContent = near < 0 ? "rest" : Math.round(leaves.find((f) => f.o === near).sp.t) + "°";
    loop.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { const x = (sx - C.ox) / (C.S * Math.SQRT1_2) + D; at = x < -14 || x > 98 || sy < 30 || sy > 305 ? null : clamp(x, 8, 78); retarget(); },
    leave: () => { at = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  for (const f of leaves) draw(f);
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "beekeepingshop",
  means: "A farm shop in a small barn: the half door and shutters open, widest by the pointer, and the produce table rolls along to it.",
  rules: [1, 3, 5, 8],
  range: [16, 34, 70],
  tour: [[148, 142], [185, 164], [225, 183], null],
  mount,
});

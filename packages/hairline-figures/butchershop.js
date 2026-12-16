/**
 * Butcher shop: hams, sausages and a salami on a rail along the tiled wall, a
 * glass meat counter with the scales on it, a chopping block with its cleaver
 * and the cold-room door. The pointer brushes along the rail: the piece it
 * touches swings away from it and the ones beside it are pushed less. At rest
 * they hang at their own small angles, the middle ham bright. The slider is
 * how far they swing.
 *
 * The pattern: a falloff along a row (terrain), one spring per piece; pieces
 * are picked by the screen x of their resting middles.
 */
const {
  Cam, circ, disposer, facing, fillet, fit, hull, mk, open, pointer,
  poly, prism, proj, put, rad, register, rings, rrect, seg, solid,
  spring, stepS,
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
const RAIL = 77, RY = 14, FAV = 2;
const ROW = [[24, "ham", 3], [41, "links", -4], [58, "ham", -3], [76, "salami", 4], [93, "ham", 2]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, line, wire, box, cyl, soft, loaf, fy, fx } = kit(svg, 1.78, 110, 102, 84);
  let reach = value;

  // tiles to shoulder height on the right wall
  for (const z of [13, 26, 39]) wire(g, [[1, 0, z], [109, 0, z]]);
  for (let k = 0; k < 3; k++) for (let x = k % 2 ? 9 : 18; x < 108; x += 18) wire(g, [[x, 0, k * 13], [x, 0, k * 13 + 13]]);
  // the cold-room door, its straps and its lever
  box(g, 0, 10, 3.4, 48, 0, 66, 1, 0.6);
  line(g, fx(3.4, 13, 3, 45, 63, 2));
  line(g, fx(3.4, 22, 38, 36, 54, 3), "");
  for (const z of [10, 56]) box(g, 3.4, 9, 5, 21, z, z + 4, 0.6, 0.4);
  box(g, 3.4, 39, 5.4, 43, 26, 36, 0.8, 0.4); loaf(g, [[7, 41, 31, 1.3], [7, 31, 31, 1.3]]);
  // knives on their strip
  box(g, 0, 56, 2, 96, 56, 60, 0.6, 0.4);
  for (const [y, w, l] of [[62, 3, 22], [73, 2, 18], [85, 4, 14]]) {
    line(g, poly(fillet([P(2, y - w, 60), P(2, y + w, 60), P(2, y + w, 60 - l + w * 2), P(2, y - w, 60 - l)], [1, 1, 3, 1], 4)), "");
    loaf(g, [[2.4, y, 62, 1.5], [2.4, y, 70, 1.5]], "");
  }

  // the rail on its brackets
  for (const x of [8, 102]) box(g, x - 1, 0, x + 1, RY, RAIL, RAIL + 2, 0.6, 0.4);
  box(g, 4, RY - 1, 107, RY + 1, RAIL, RAIL + 2, 0.8, 0.5);
  const hung = ROW.map(([x, kind, rest]) => {
    const p = mk("g", {}, g), n = kind === "links" ? 3 : 1;
    return { x, kind, rest, hook: line(p, "", "nf"), bone: line(p, "", "sil"), meat: Array.from({ length: n }, () => line(p, "", "sil")), net: line(p, ""), sx: P(x, RY, 55)[0], a: spring(rest), last: NaN };
  });

  function draw(h) {
    const a = rad(h.last = h.a.x), c = Math.cos(a), s = Math.sin(a);
    const at = (d, o) => [h.x + d * s + o * c, RY, RAIL - d * c + o * s];
    const b = (d, o, r) => [...at(d, o), r], path = (pts) => open(pts.map((q) => P(...q)));
    const band = (d, w, dip) => path(Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1; return at(d + dip * (1 - u * u), u * w); }));
    h.hook.setAttribute("d", path([at(-1, 0), at(6, 0)]));
    if (h.kind === "ham") {
      h.bone.setAttribute("d", soft([b(5, 0, 1.6), b(12, 0, 1.6)]));
      h.meat[0].setAttribute("d", soft([b(11, 0, 3), b(20, -0.6, 6.4), b(27, 0, 8.6)]));
      h.net.setAttribute("d", band(15, 4.4, 2.6) + band(21, 7, 2.6) + band(27, 9, 2.6));
    } else if (h.kind === "links") {
      h.meat.forEach((m, k) => m.setAttribute("d", soft([b(9 + k * 10.4, -0.8, 3.4), b(12.4 + k * 10.4, 0.8, 3.4)])));
    } else {
      h.meat[0].setAttribute("d", soft([b(10, 0, 3.6), b(13, 0, 4.8), b(29, 0, 4.8), b(32, 0, 3.6)]));
      h.net.setAttribute("d", [13, 18, 23, 28].map((d) => band(d, 4.9, 1.6)).join(""));
    }
  }

  // the meat counter: plinth, glass case with a raked front, top
  box(g, 42, 50, 106, 74, 0, 20, 1.6);
  for (const x of [63, 84]) wire(g, [[x, 74, 2], [x, 74, 18]]);
  const CASE = [[51, 20], [73, 20], [73, 24], [61, 43], [51, 43]], end = (x, k) => CASE.map(([y, z]) => P(x, 60 + (y - 60) * k, 31 + (z - 31) * k));
  line(g, poly(hull(end(43, 1).concat(end(105, 1)))), "sil");
  line(g, poly(end(105, 0.84)));
  const glass = (x, t) => P(x, 73 - 12 * t, 24 + 19 * t);
  const blob = (x, t, w, h) => Array.from({ length: 22 }, (_, i) => { const q = (i / 22) * Math.PI * 2; return glass(x + w * Math.cos(q) * (1 - 0.18 * Math.sin(q)), t + h * Math.sin(q + 0.5 * Math.cos(q))); });
  line(g, poly(rrect(45, 0.04, 103, 0.95, 0.04, 2).map((q) => glass(q.u, q.v))));
  line(g, open([glass(45, 0.5), glass(103, 0.5)]));
  for (const x of [53, 68.5, 84, 97]) { line(g, poly(blob(x, 0.26, 5.6, 0.17)), ""); line(g, poly(blob(x - 2, 0.28, 1.5, 0.06))); }
  for (let x = 50; x < 102; x += 6.6) line(g, poly(hull([...blob(x - 1, 0.63, 1.5, 0.06), ...blob(x + 1, 0.82, 1.5, 0.06)])), "");
  box(g, 41, 49, 107, 62, 43, 45, 1.4);
  // the scales
  box(g, 86, 51, 98, 59, 45, 52, 1.4); line(g, fy(59, 88.5, 46.4, 95.5, 50.8, 2));
  cyl(g, 92, 55, 1.2, 52, 54, 0); cyl(g, 92, 55, 7, 54, 55.6, 1);

  // the chopping block, its cleaver standing in it
  for (const [x, y] of [[9, 64], [29, 64], [9, 86], [29, 86]]) box(g, x, y, x + 5, y + 5, 0, 14, 1);
  box(g, 7, 62, 36, 93, 13, 27, 2, 1.2);
  for (const z of [17.5, 22.5]) { wire(g, [[10, 93, z], [33, 93, z]]); wire(g, [[36, 65, z], [36, 90, z]]); }
  line(g, poly(fillet([P(13, 78, 27), P(27, 78, 27), P(28, 78, 40), P(13, 78, 40)], [0.6, 0.6, 2, 2], 4)), "sil");
  wire(g, [[14.5, 78, 30], [26, 78, 30]]);
  const [ex, ey] = P(16.5, 78, 37);
  line(g, poly(circ(1.6, 14).map((q) => [ex + q.u, ey + q.v])));
  loaf(g, [[29, 78, 38.4, 1.7], [39, 78, 40, 1.9]]);

  const B = register(stage, (dt) => {
    let m = false;
    for (const h of hung) { if (stepS(h.a, dt)) m = true; if (h.a.x !== h.last) draw(h); }
    return m;
  });
  bag.add(B.unregister);

  function brush(p) {
    const act = p ? hung.reduce((a, h, i) => (Math.abs(p[0] - h.sx) < Math.abs(p[0] - hung[a].sx) ? i : a), 0) : FAV;
    hung.forEach((h, i) => {
      // pushed away from the pointer, which stands on one side of the piece it touches
      const side = i === act ? (p && p[0] > h.sx ? -1 : 1) : Math.sign(i - act);
      h.a.t = p ? Math.max(side * 34 * reach * Math.pow(0.88, Math.abs(i - act)), -0.75 * h.x) : h.rest; // short of the wall
      for (const m of h.meat) m.classList.toggle("hi", i === act);
    });
    read.textContent = p ? Math.round(Math.abs(hung[act].a.t)) + "°" : "rest";
    B.wake();
  }
  brush(null);
  bag.add(pointer(stage, { move: brush, leave: () => brush(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "butchershop",
  means: "A butcher shop cut open: the hams and sausages on the rail swing away as the pointer brushes past them.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.85, 1],
  tour: [[215, 110], [255, 125], [305, 150], null],
  mount,
});

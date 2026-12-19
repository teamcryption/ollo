/**
 * Hardware store: a rack of timber and pipe along one wall, a pegboard of
 * tools over small-parts drawers along the other, a pyramid of paint cans and
 * a barrel of handles on the floor. The tool the pointer comes to lifts off
 * the board toward the customer, leaving its painted outline behind, and its
 * neighbours follow, less with distance. At rest the hammer is bright. The
 * slider is how far out they come.
 *
 * The pattern: a falloff along a row (terrain), one spring per tool; tools
 * are picked by their resting screen x.
 */
const {
  Cam, circ, disposer, facing, fillet, fit, hull, mk, open, pointer,
  poly, prism, proj, put, rad, register, ringAt, rings, rrect, seg,
  solid, spring, stepS,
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
const FAV = 0, BOARD = 2.4, OUT = 30;
const bar = (x, z0, z1, w0, w1 = w0) => [[x - w0, z0], [x + w0, z0], [x + w1, z1], [x - w1, z1]];
const knob = (x, z, r, n = 20) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * Math.PI * 2), z + r * Math.sin((i / n) * Math.PI * 2)]);
// each tool: its middle, its convex pieces, the lines on its face
const TOOLS = [
  { x: 32, pieces: [bar(32, 38, 66, 2.2, 1.7), [[22.5, 68], [27, 65.5], [40, 65.5], [40, 73.5], [28, 73.5], [22.5, 71]]], marks: [[[35.6, 66.4], [35.6, 72.6]]] },
  { x: 52, pieces: [[[51, 37], [54, 37], [58.5, 63], [45.5, 63]], [[44.5, 62], [59.5, 62], [60, 76], [47, 76]]], marks: [[[49.5, 65.5], [55.5, 65.5], [55.8, 72.5], [50.4, 72.5], [49.5, 65.5]], [[54, 41], [53, 43], [54.8, 45], [53.6, 47], [55.6, 49], [54.4, 51], [56.2, 53], [55, 55], [57, 57]]] },
  { x: 71, pieces: [bar(71, 44, 68, 2), knob(71, 41.5, 5), knob(71, 70, 6.4)], marks: [[...knob(71, 41.5, 2.4), [73.4, 41.5]], [[68.6, 75], [68.6, 70], [71, 68], [73.4, 70], [73.4, 75]]] },
  { x: 86, pieces: [bar(86, 38, 60, 1.1), bar(86, 59, 76, 2.8, 3.6)], marks: [[[84.8, 62], [84.4, 73]], [[87.2, 62], [87.6, 73]]] },
  { x: 100, pieces: [bar(100, 59, 76, 1.8, 2.4), [[100, 37], [106, 52], [102.4, 60], [97.6, 60], [94, 52]]], marks: [[[100, 41], [100, 57]]] },
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, line, wire, box, cyl, loaf, fy } = kit(svg, 1.76, 112, 102, 84);
  let reach = value;

  // the rack: posts, then arms and their load from the bottom up
  const YS = [16, 52, 88];
  for (const y of YS) box(g, 0, y - 1.6, 3, y + 1.6, 0, 78, 0.7, 0.5);
  const arms = (z) => { for (const y of YS) box(g, 3, y - 1.6, 19, y + 1.6, z, z + 2.6, 0.7, 0.5); };
  arms(8);
  for (const [x, y, z] of [[3.6, 96, 10.6], [11.2, 93, 10.6], [3.6, 91, 17.6], [11.2, 97, 17.6]]) box(g, x, 8, x + 7, y, z, z + 6.6, 0.8, 0.6);
  arms(34);
  for (const [k, y] of [[0, 97], [1, 93], [2, 96], [3, 90]]) box(g, 3.6, 8, 18, y, 36.6 + k * 2.6, 39 + k * 2.6, 0.7, 0.5);
  arms(58);
  for (const [x, y, z] of [[5.8, 95, 63], [10.9, 92, 63], [16, 96, 63], [8.4, 93, 67.4], [13.5, 97, 67.4]]) {
    loaf(g, [[x, 8, z, 2.5], [x, y, z, 2.5]]);
    const [a, b] = P(x, y, z);
    line(g, poly(circ(2.6, 14).map((q) => [a + q.u, b + q.v])));
  }

  // the pegboard with its holes, and each tool's outline painted on it
  box(g, 20, 0, 109, BOARD, 33, 80, 1, 0.5);
  for (let x = 25; x < 108; x += 7) for (let z = 37; z < 79; z += 7.6) { const [cx, cy] = P(x, BOARD, z); mk("circle", { cx, cy, r: 0.7, class: "dot off" }, g); }
  for (const t of TOOLS) for (const q of t.pieces) line(g, poly(q.map(([x, z]) => P(x, BOARD, z))));
  // the small-parts drawers
  box(g, 20, 0, 109, 15, 0, 26, 1.2);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) {
    const x = 22.5 + i * 14.2, z = 3 + j * 11;
    line(g, fy(15, x, z, x + 12.6, z + 9.4, 1), "");
    wire(g, [[x + 4, 15, z + 4.8], [x + 8.6, 15, z + 4.8]], "nf sil");
  }

  // the tools, in front of the board
  const o = P(0, 0, 0), e = P(0, 1, 0);
  const tools = TOOLS.map((t) => {
    const p = mk("g", {}, g);
    const sils = t.pieces.map((q) => {
      const cut = fillet(q, Array(q.length).fill(q.length > 9 ? 0.1 : 1), 3);
      return line(p, poly(hull([BOARD, BOARD + 2].flatMap((y) => cut.map(([x, z]) => P(x, y, z))))), "sil");
    });
    for (const m of t.marks) wire(p, m.map(([x, z]) => [x, BOARD + 2, z]));
    return { p, sils, sx: P(t.x, BOARD + 2, 56)[0], d: spring(0), last: NaN };
  });

  // the floor: a barrel of handles, then the pyramid of paint cans
  for (const b of [[[34, 74, 14], [32, 68, 50]], [[38, 73, 14], [42, 72, 56]], [[36, 78, 14], [34, 83, 46]]]) loaf(g, b.map((q) => [...q, 1.2]));
  const drum = [[7, 0], [8.8, 10], [7.6, 20]];
  put(solid(g), { sil: poly(hull(drum.flatMap(([r, z]) => ringAt(P, disc(36, 76, r), z)))), crease: poly(ringAt(P, disc(36, 76, 6.6), 20)) });
  const hoop = (x, y, r, z) => wire(g, Array.from({ length: 13 }, (_, i) => { const a = rad(-45 + i * 15); return [x + r * Math.cos(a), y + r * Math.sin(a), z]; }));
  hoop(36, 76, 8.2, 5); hoop(36, 76, 8.4, 15);
  for (const b of [[[34.6, 75, 18], [33.5, 72, 32]], [[38, 73, 18], [39, 72.7, 28]], [[35.6, 78.6, 18], [35, 80.6, 32]]]) loaf(g, b.map((q) => [...q, 1.2]), "fo");
  const can = (x, y, z) => {
    cyl(g, x, y, 8.4, z, z + 15, 1.6);
    hoop(x, y, 8.4, z + 3.4); hoop(x, y, 8.4, z + 10.6);
    wire(g, Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI, s = 6 * Math.cos(a), f = 6 * Math.sin(a); return [x + s + f, y - s + f, z + 12.6 - 5 * Math.sin(a)]; }), "nf");
  };
  for (const x of [62, 79.6, 97.2]) can(x, 78, 0);
  for (const x of [70.8, 88.4]) can(x, 78, 15.4);
  can(79.6, 78, 30.8);

  const B = register(stage, (dt) => {
    let m = false;
    for (const t of tools) {
      if (stepS(t.d, dt)) m = true;
      if (t.d.x === t.last) continue;
      t.last = t.d.x;
      t.p.setAttribute("transform", `translate(${((e[0] - o[0]) * t.last).toFixed(2)} ${((e[1] - o[1]) * t.last).toFixed(2)})`);
    }
    return m;
  });
  bag.add(B.unregister);

  function pick(p) {
    const act = p ? tools.reduce((a, t, i) => (Math.abs(p[0] - t.sx) < Math.abs(p[0] - tools[a].sx) ? i : a), 0) : FAV;
    tools.forEach((t, i) => {
      t.d.t = p ? OUT * reach * [1, 0.64, 0.4, 0.26, 0.16][Math.abs(i - act)] : 0;
      t.sils.forEach((s) => s.classList.toggle("hi", i === act));
    });
    read.textContent = p ? Math.round(tools[act].d.t * 2) + " cm" : "rest";
    B.wake();
  }
  pick(null);
  bag.add(pointer(stage, { move: pick, leave: () => pick(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "hardwarestore",
  means: "A hardware store cut open: the tool nearest the pointer lifts off the pegboard and leaves its outline behind.",
  rules: [1, 3, 5, 8],
  range: [0.35, 0.9, 1],
  tour: [[235, 110], [285, 130], [310, 150], null],
  mount,
});

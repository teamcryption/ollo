/**
 * Blacksmith's shop: a stone forge under its hood and chimney, a great
 * bellows on a stand blowing into it, tongs on the wall, a tilt hammer over
 * an anvil on its stump and a quench tub. The pointer brings the heat: the
 * nearer the anvil it comes, the further the bellows close, the higher the
 * fire stands and the lower the hammer falls. At rest the fire burns low,
 * bright, with the hammer raised. The slider is how hard the forge is blown.
 *
 * The pattern: one continuous value (terrain's spring) moving three things;
 * the hit is on the floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, rrect, seg, unproj,
  spring, stepS, tween, tset, tval, tdone, disposer, mk, pointer, put, register, solid,
} = HL;

/** The scene's slab, camera and few builders: boxes, rounds, tubes, marks on a face; walls on request. */
function kit(svg, S, W, D, H, walls, top = H) {
  const T = 4, C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, top], ...(walls ? [[-T, D, H], [W, -T, H]] : [])], 200, 162);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const path = (p, pts, cls) => line(p, open(pts.map((q) => P(...q))), cls);
  const boxIn = (s, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const box = (p, ...a) => boxIn(solid(p), ...a);
  const disc = (x, y, r) => circ(r, 36).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cylIn = (s, x, y, r, z0, z1, b = 0.8) => { put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1)); return s; };
  const cyl = (p, ...a) => cylIn(solid(p), ...a);
  const ring = (x, y, r, z) => poly(disc(x, y, r).map((q) => P(q.u, q.v, z)));
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 16).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const tubeD = (pts, r) => poly(hull(pts.flatMap((a, k) => ball(a, r[k] ?? r))));
  const tube = (p, pts, r, cls = "sil") => line(p, tubeD(pts, r), cls);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const loop = (ax, x, y, z, r) => circ(r, 40).map((q) => (ax === "x" ? P(x, y + q.u, z + q.v) : P(x + q.u, y, z + q.v)));
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  if (walls) {
    const b = 0.9, i = T - b;
    put(solid(g), {
      sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
      crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
    });
  }
  return { C, P, front, g, line, path, box, boxIn, cyl, cylIn, disc, ring, tube, tubeD, fy, fx, loop };
}

const FX = 60, FY = 17, ZF = 24, PV = [33, 73, 40], ARM = 41;
// the fire's tongues: place along the hearth, width, height at rest and how much the blast adds
const FIRE = [[-9, 3.4, 8, 10], [9, 3.4, 8, 9], [-3.4, 4, 13, 16], [4, 4, 10, 13]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, front, g, line, path, box, cyl, disc, ring, tube, fy, fx, loop } = kit(svg, 1.82, 112, 100, 74, true, 88);
  let blast = value;
  // the tongs on their rail: two long reins crossing at the rivet, jaws below
  box(g, 0, 36, 3, 92, 60, 64, 1, 0.6);
  const tongs = [44, 58, 72, 85].map((y, k) => ({ y, z: 30 + (k % 2) * 4, l: line(g, "", "nf"), r: line(g, "", "nf"), o: line(g, "", "") }));
  const swing = (q, a) => {
    const at = (v, z) => P(1, v + a * (60 - z), z);
    [q.l, q.r].forEach((el, i) => {
      const s = i * 2 - 1;
      el.setAttribute("d", open(fillet([[s * 3.4, 60], [s * 3, 46], [0, q.z], [-s * 4, q.z - 5], [-s * 0.8, q.z - 11]], [0, 6, 2, 3, 0], 4).map(([v, z]) => at(q.y + v, z))));
    });
    q.o.setAttribute("d", poly(circ(1.6, 16).map((v) => at(q.y + v.u, q.z + v.v))));
  };
  // the bellows on its stand: a pear-shaped board, hinged at the nozzle
  for (const [x, y] of [[4, 5], [4, 27], [24, 5], [24, 27]]) box(g, x, y, x + 3, y + 3, 0, 17, 0.6, 0.4);
  box(g, 2, 3, 29, 32, 15, 18, 1.4);
  tube(g, [[33, FY, 20], [46, FY, 20]], [3, 1.6]);
  const pear = fillet([[3, 4], [20, 4], [36, 14], [36, 20], [20, 30], [3, 30]], [9, 14, 2, 2, 14, 9], 6);
  const sack = line(g, "", "sil"), pleats = line(g, ""), lid = line(g, "", "sil"), knob = line(g, "", "sil");
  // the forge: a stone block with its courses, the hearth's rim and the coals
  box(g, 42, 0, 82, 34, 0, ZF, 2, 1.3);
  path(g, [[43, 34, 8], [81, 34, 8]]); path(g, [[43, 34, 16], [81, 34, 16]]);
  path(g, [[82, 1, 8], [82, 33, 8]]); path(g, [[82, 1, 16], [82, 33, 16]]);
  line(g, [[52, 0], [68, 0], [60, 8], [75, 8], [48, 8], [52, 16], [68, 16]].map(([x, z]) => seg(P(x, 34, z + 0.8), P(x, 34, z + 7))).join("") + [[12, 0], [24, 0], [18, 8], [8, 16], [25, 16]].map(([y, z]) => seg(P(82, y, z + 0.8), P(82, y, z + 7))).join(""));
  line(g, poly(rrect(46, 4, 78, 30, 6, 6).map((q) => P(q.u, q.v, ZF))), "");
  const fire = FIRE.map(() => line(g, "", "sil hi"));
  for (const [x, y, r] of [[50, 20, 2.4], [55, 24, 2.8], [61, 25.5, 3], [67, 24, 2.7], [72, 20.5, 2.4]]) tube(g, [[x, y, ZF + 1]], r, "");
  // the hood: a tapered canopy on the wall, and its chimney
  const rg = (a, z) => a.map((q) => P(q.u, q.v, z));
  const foot = rrect(40, 0, 84, 32, 3, 6), top = rrect(53, 0, 71, 14, 2, 6), keep = rrect(54, 1, 70, 13, 1.4, 6);
  box(g, 40, 0, 84, 32, 54, 58, 3, 1);
  line(g, poly(hull(rg(foot, 58).concat(rg(top, 73)))), "sil");
  line(g, poly(rg(keep, 73)));
  box(g, 54, 1, 70, 13, 73, 88, 2, 1.2);

  // the tilt hammer: two posts, the helve on its pin, the head; under it the anvil on a stump
  box(g, PV[0] - 3, PV[1] - 8, PV[0] + 3, PV[1] - 4, 0, 46, 1, 0.6);
  cyl(g, 74, 73, 11, 0, 13, 1.4); line(g, ring(74, 73, 5, 13));
  box(g, 66, 66, 82, 80, 13, 16, 1.6, 0.8); box(g, 70, 68, 78, 78, 16, 21, 1.4, 0);
  line(g, poly(hull([[68.5, 82, 27], [79.5, 82, 27], [69, 82, 21], [79, 82, 21], [73.4, 98, 27], [74.6, 98, 27], [74, 97, 25]].map((a) => P(...a)))), "sil");
  path(g, [[69.4, 82, 27], [73.6, 97, 27]]);
  box(g, 68, 61, 80, 83, 21, 28, 1, 0.9);
  const helve = line(g, "", "sil"), head = line(g, "", "sil"), edge = line(g, "");
  box(g, PV[0] - 3, PV[1] + 4, PV[0] + 3, PV[1] + 8, 0, 46, 1, 0.6);
  line(g, poly(loop("y", PV[0], PV[1] + 8, PV[2], 2)), "");
  // the quench tub
  cyl(g, 13, 88, 10, 0, 17, 1.3); line(g, ring(13, 88, 6, 17));

  const heat = spring(0);
  let last = NaN;
  function draw() {
    const t = heat.x;
    if (t === last) return;
    last = t;
    const open0 = 18 * (1 - 0.82 * t) + 2, at = (z0, f) => pear.map(([x, y]) => [x, y, z0 + f * open0 * (36 - x) / 33]);
    const px = (a) => a.map((q) => P(...q));
    sack.setAttribute("d", poly(hull(px(at(18, 0)).concat(px(at(20, 1))))));
    pleats.setAttribute("d", [0.28, 0.52, 0.76].map((f) => open(px(at(19.5, f).filter((q) => q[1] > 18 && q[0] < 35)))).join(""));
    lid.setAttribute("d", poly(hull(px(at(20, 1)).concat(px(at(22.4, 1))))));
    knob.setAttribute("d", poly(px(at(22.4, 1).map(([x, y, z]) => [lerp(16, x, 0.8), lerp(FY, y, 0.8), z]))));
    tongs.forEach((q, k) => swing(q, (0.24 - k * 0.03) * t));
    FIRE.forEach(([d, w, h0, h1], k) => {
      const x = FX + d, h = h0 + h1 * t, c = [[x - w, 0], [x - w * 1.05, h * 0.35], [x + w * 0.25, h], [x + w * 1.05, h * 0.4], [x + w, 0]];
      fire[k].setAttribute("d", poly(fillet(c, [1, w, 0.5, w, 1], 5).map(([a, z]) => P(a, FY + (k > 1 ? 4 : 0), ZF + z))));
    });
    const a = 0.52 * (1 - t) - 0.03, co = Math.cos(a), si = Math.sin(a), pt = (u, v, y) => P(PV[0] + u * co - v * si, y, PV[2] + u * si + v * co);
    const beam = (u0, v0, u1, v1, y0, y1) => poly(hull([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].flatMap(([u, v]) => [pt(u, v, y0), pt(u, v, y1)])));
    helve.setAttribute("d", beam(-24, -2.4, ARM + 5, 2.4, PV[1] - 2.6, PV[1] + 2.6));
    head.setAttribute("d", beam(ARM - 6, -10.5, ARM + 6, 7, PV[1] - 5.5, PV[1] + 5.5));
    edge.setAttribute("d", open([pt(ARM - 5, 6, PV[1] + 5.5), pt(ARM + 5, 6, PV[1] + 5.5), pt(ARM + 5, -9.5, PV[1] + 5.5)]) + seg(pt(ARM + 6, 6, PV[1] + 4.5), pt(ARM + 6, 6, PV[1] - 4.5)));
  }
  const B = register(stage, (dt) => { const m = stepS(heat, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim(p) {
    let t = 0;
    if (p) { const [x, y] = unproj(C, p[0], p[1], 14); t = clamp(1.12 - Math.hypot(x - 74, y - 73) / 120, 0.2, 1) * blast; }
    heat.t = t;
    read.textContent = p ? 400 + Math.round(t * 90) * 10 + " °C" : "rest";
    B.wake();
  }
  draw(); aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { blast = v; }, destroy: bag.dispose };
}

hairline({
  name: "blacksmithshop",
  means: "A blacksmith's shop: near the anvil the pointer closes the bellows, raises the fire and brings the tilt hammer down.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1],
  tour: [[120, 220], [165, 215], [194, 213], null],
  mount,
});

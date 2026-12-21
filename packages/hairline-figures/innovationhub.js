/**
 * Innovation hub: a maker space. A laser cutter with a glazed lid stands on
 * one wall, its hose going up to a duct; a bench with a 3D printer and a vice
 * runs under a pegboard of tools on the other, with two stools before it. The
 * pointer opens the lid: the higher it is over the machine the wider the lid
 * stands, and the cutting head slides along its gantry after it, as the stools make room. At rest the
 * lid is ajar, bright. The slider is how far the lid can open.
 *
 * The pattern: a continuous aim (terrain's spring, on an angle and a slide);
 * the hit is measured against the machine's resting place.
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

const X0 = 36, X1 = 104, Y0 = 8, Y1 = 50, ZT = 28, REST = 16;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, line, path, box, cyl, tube, fx } = kit(svg, 1.78, 124, 112, 84, true);
  let max = value;

  // the pegboard, its holes and its tools: a saw, a hammer, a spanner, a square
  line(g, fx(0.5, 34, 42, 106, 76, 2), "sil");
  for (let y = 40; y < 104; y += 8) for (let z = 47; z < 75; z += 8) { const p = P(0.5, y, z); mk("circle", { class: "dot off", cx: p[0], cy: p[1], r: 0.7 }, g); }
  const flat = (pts, r = 0.8) => poly(fillet(pts.map(([y, z]) => P(0.8, y, z)), pts.map(() => r * 1.8), 3));
  line(g, flat([[102, 72], [92, 72], [92, 63], [101, 62]], 1.6), "sil");
  line(g, flat([[92, 71.5], [70, 67], [70, 64.5], [92, 64]], 0.4), "sil");
  line(g, flat([[63, 66], [60, 66], [60, 46], [63, 46]]), "sil");
  line(g, flat([[67, 72], [55, 72], [55, 66], [67, 66]], 1.2), "sil");
  line(g, flat([[49, 66], [46, 66], [46, 47], [49, 47]]), "sil");
  line(g, flat([[52, 73], [49.4, 73], [49.4, 69], [45.6, 69], [45.6, 73], [43, 73], [43, 65], [52, 65]], 1), "sil");
  line(g, flat([[100, 58], [97, 58], [97, 49], [82, 49], [82, 46], [100, 46]], 0.5), "sil");

  // the duct, and the hose from the cutter up into it
  box(g, 80, 0, 112, 12, 70, 80, 2);
  tube(g, [[96, 6, 20], [96, 6, 71]], 4);
  for (let z = 34; z < 70; z += 5) path(g, [[92.4, 8, z], [96, 10, z], [99.6, 8, z]]);

  // the cutter: a cabinet on a plinth, its bed sunk in the top
  box(g, X0 + 3, Y0 + 2, X1 - 3, Y1 - 3, 0, 4);
  box(g, X0, Y0, X1, Y1, 4, ZT, 3, 1.2);
  for (const x of [X0 + 22, X0 + 46]) line(g, seg(P(x, Y1, 6), P(x, Y1, 20)));
  for (const x of [X0 + 18, X0 + 26]) line(g, seg(P(x, Y1, 11), P(x, Y1, 15)), "nf");
  const bed = (x0, y0, x1, y1, z, r) => poly(rrect(x0, y0, x1, y1, r, 4).map((q) => P(q.u, q.v, z)));
  line(g, bed(X0 + 5, Y0 + 5, X1 - 13, Y1 - 5, ZT, 2), "");
  line(g, bed(X0 + 8, Y0 + 9, X1 - 16, Y1 - 8, ZT, 1));
  const gear = [...Array(48)].map((_, i) => { const a = i / 48 * Math.PI * 2, r = i % 6 < 3 ? 10 : 7.6; return P(X0 + 24 + r * Math.cos(a), Y0 + 23 + r * Math.sin(a), ZT); });
  line(g, poly(gear), "nf");
  line(g, poly(circ(3, 24).map((q) => P(X0 + 24 + q.u, Y0 + 23 + q.v, ZT))), "nf");
  const pad = P(X1 - 6, Y1 - 12, ZT);
  mk("circle", { class: "dot m", cx: pad[0], cy: pad[1], r: 1.6 }, g);
  line(g, bed(X1 - 10, Y0 + 10, X1 - 3, Y0 + 24, ZT, 1));
  const gantry = solid(g), head = solid(g), gx = mk("g", {}, g), lid = line(gx, "", "sil"), glass = line(gx, "", "nf"), lip = line(gx, "");
  { const [a, i] = rings(X0 + 5, Y0 + 32, X1 - 13, Y0 + 35, 0.8, 0.5); put(gantry, prism(P, facing(Cam(45, 0.5, 1)), a, i, ZT + 1, ZT + 3)); }

  // the bench on the pegboard's wall, a printer and a vice on it
  for (const y of [44, 100]) box(g, 2, y, 6, y + 4, 0, 24, 0.8, 0.5);
  for (const y of [44, 100]) box(g, 20, y, 24, y + 4, 0, 24, 0.8, 0.5);
  box(g, 0, 40, 27, 108, 24, 28, 1.6);
  box(g, 4, 76, 24, 100, 28, 31, 1.4);
  for (const y of [77, 96]) box(g, 5, y, 8, y + 3, 31, 52, 0.6, 0.4);
  box(g, 5, 77, 8, 99, 50, 54, 0.6, 0.4);
  box(g, 7, 85, 13, 92, 42, 49, 1, 0.6);
  cyl(g, 15, 88, 5, 31, 36, 1);
  box(g, 9, 50, 20, 60, 28, 34, 1.4); box(g, 8, 47, 22, 50.5, 31, 38, 0.8, 0.5); box(g, 8, 57, 22, 60.5, 31, 38, 0.8, 0.5);

  // two stools, which slide back as the lid goes up
  const stools = [[48, 88, -0.1, 0.12], [80, 72, 0.1, 0.36]].map(([x, y, vx, vy]) => {
    const h = mk("g", {}, g);
    for (const [u, v] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) tube(h, [[x + u * 1.4, y + v * 1.4, 0.8], [x + u * 0.8, y + v * 0.8, 19]], 0.9);
    line(h, poly(circ(6.6, 30).map((q) => P(x + q.u, y + q.v, 7))), "nf");
    cyl(h, x, y, 10.5, 18, 22, 1.2);
    return { h, vx, vy };
  });

  const ang = spring(REST), slide = spring(60);
  let la = NaN, ls = NaN;
  const L = Y1 - Y0 - 1, TH = 5;
  function drawLid(deg) {
    if (Math.abs(deg - la) < 0.01) return;
    la = deg;
    drawStools(deg);
    const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), at = (x, u, v) => P(x, Y0 + u * c - v * s, ZT + 0.6 + u * s + v * c);
    const sec = rrect(0, 0, L, TH, 1.6, 4), up = 0.612 * s < 0.5 * c, v = up ? TH : 0;
    const face = (b, r, e) => rrect(X0 + b, b, X1 - b - e, L - b, r, 4).map((q) => at(q.u, q.v, v));
    lid.setAttribute("d", poly(hull([X0, X1].flatMap((x) => sec.map((q) => at(x, q.u, q.v))))));
    glass.setAttribute("d", poly(face(7, 2, 6)));
    lip.setAttribute("d", poly(face(1.2, 1, 0)));
  }
  function drawStools(deg) {
    const o = P(0, 0, 0), t = deg - REST;
    for (const q of stools) { const b = P(q.vx * t, q.vy * t, 0); q.h.setAttribute("transform", `translate(${(b[0] - o[0]).toFixed(2)} ${(b[1] - o[1]).toFixed(2)})`); }
  }
  function drawHead(x) {
    if (Math.abs(x - ls) < 0.01) return;
    const [a, i] = rings(x - 4, Y0 + 30, x + 4, Y0 + 37, 1, 0.8);
    put(head, prism(P, facing(Cam(45, 0.5, 1)), a, i, ZT + 1, ZT + 6));
    ls = x;
  }
  const B = register(stage, (dt) => {
    const a = stepS(ang, dt), b = stepS(slide, dt);
    drawLid(ang.x); drawHead(slide.x);
    return a || b;
  });
  bag.add(B.unregister);

  const c = P((X0 + X1) / 2, Y1, ZT);
  function aim(p) {
    const on = p && Math.abs(p[0] - c[0]) < 110 && Math.abs(p[1] - c[1]) < 110;
    const t = on ? clamp((c[1] + 50 - p[1]) / 70, 0, 1) : 0;
    ang.t = on ? lerp(8, max, t) : REST;
    slide.t = on ? clamp((X0 + X1) / 2 + (p[0] - c[0]) * 0.5, X0 + 10, X1 - 20) : 60;
    read.textContent = on ? Math.round(ang.t) + "°" : "rest";
    B.wake();
  }
  lid.classList.add("hi");
  drawLid(REST); drawHead(60); aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "innovationhub",
  means: "A maker space: the laser cutter's lid rises as the pointer climbs over it, the cutting head follows, and the stools slide back.",
  rules: [1, 3, 5, 8],
  range: [55, 78, 88],
  tour: [[190, 190], [243, 150], [290, 175], null],
  mount,
});

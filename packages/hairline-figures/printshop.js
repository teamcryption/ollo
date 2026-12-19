/**
 * Print shop: a wide-format printer on its stand under a row of hung proofs,
 * paper rolls racked end-on over a cutting table, and spare rolls standing in
 * the corner. The pointer draws the print out of the printer, down to the
 * floor and along it; the cutter's head runs along its rail and the racked
 * rolls slide out on their pegs as it comes. At
 * rest a short print hangs from the slot, its edge bright. The slider is how
 * far the print may run.
 *
 * The pattern: a strip fed along a fixed path; the hit is on the floor plane.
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

const X0 = 33, X1 = 87, REST = 22, FULL = 66;
// where the paper is, s units on from the slot: over the lip, down, then along the floor
const PATH = fillet([[25, 34], [34, 34], [42, 0.6], [100, 0.6]], [1, 9, 18, 1], 8);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, line, path, box, cyl, tube, fx, fy, loop, wheel, shift } = kit(svg, 1.86, 112, 98, 78);
  let reach = value;

  // three proofs on the wall, over the printer
  for (const [k, x] of [22, 50, 78].entries()) {
    line(g, fy(0, x, 52 - (k % 2) * 3, x + 22, 73, 0.8), "");
    if (k === 0) line(g, poly(loop("y", x + 11, 0, 63, 6)));
    if (k === 1) path(g, [[x + 3, 0, 53], [x + 9, 0, 64], [x + 13, 0, 58], [x + 16, 0, 62], [x + 19, 0, 53]]);
    if (k === 2) for (const u of [5, 10, 15]) path(g, [[x + u, 0, 55], [x + u, 0, 58 + u * 0.8]]);
  }
  // spare rolls standing in the corner
  for (const [x, y, r, h] of [[7, 8, 5, 48], [7, 21, 4.4, 36]]) { cyl(g, x, y, r, 0, h); line(g, poly(circ(1.6, 20).map((q) => P(x + q.u, y + q.v, h)))); }
  // rolls on the wall, end-on, in a honeycomb
  const rolls = [[44, 45, 7], [52, 59, 7], [60, 45, 7], [68, 59, 7], [76, 45, 7], [84, 59, 5.4]].map(([y, z, r]) => {
    line(g, poly(loop("x", 0, y, z, 3)), "");
    tube(g, [[1, y, z], [20, y, z]], 1);
    const el = mk("g", {}, g);
    wheel(el, "x", 0, y, z, r, 14, 0.3);
    return { el, mid: P(14, y, z), sp: spring(0), last: NaN };
  });

  // the cutting table, its mat, its rail and the head on it
  for (const y of [39, 88]) box(g, 3, y, 19, y + 4, 0, 19, 0.8, 0.5);
  box(g, 3, 41, 17, 90, 6, 8, 0.8, 0.5);
  box(g, 1, 35, 22, 95, 19, 22.4, 1.4);
  for (const x of [5, 9]) path(g, [[x, 39, 22.4], [x, 91, 22.4]]);
  box(g, 14, 36, 17, 94, 24, 26, 0.6, 0.4);
  const head = solid(g), knob = line(g, "", "sil");

  // the printer: stand, body, lid, window on the carriage, panel and ink bay
  for (const x of [28, 88]) { box(g, x, 9, x + 4, 29, 0, 3, 1); box(g, x, 16, x + 4, 21, 3, 26, 0.8, 0.5); }
  tube(g, [[32, 18, 12], [88, 18, 12]], 1.2);
  box(g, 21, 8, 99, 28, 26, 40, 3, 1.2);
  box(g, 23, 8, 97, 24, 40, 46, 3, 1.2);
  line(g, fy(28, 30, 32, 90, 37.5, 1.4), "");
  const car = line(g, "", "");
  line(g, fy(28, 92, 29, 97, 37, 0.8), ""); line(g, fy(28, 23, 29, 28, 37, 0.8));
  for (const y of [12, 16, 20, 24]) path(g, [[99, y, 29], [99, y, 36]]);

  // the print itself
  const sheet = line(g, "", "sil"), art = line(g, "", "nf"), art2 = line(g, ""), edge = line(g, "", "nf hi");
  const cum = PATH.reduce((a, q, i) => (i ? a.concat(a[i - 1] + Math.hypot(q[0] - PATH[i - 1][0], q[1] - PATH[i - 1][1])) : [0]), []);
  const along = (s) => {
    let i = 1;
    while (i < PATH.length - 1 && cum[i] < s) i++;
    const t = clamp((s - cum[i - 1]) / (cum[i] - cum[i - 1]), 0, 1);
    return [lerp(PATH[i - 1][0], PATH[i][0], t), lerp(PATH[i - 1][1], PATH[i][1], t)];
  };
  const on = (x, s) => { const [y, z] = along(s); return P(x, y, z); };
  const out = spring(REST);
  let last = NaN;
  // a drawn line on the paper: [x, distance back from the leading edge], cut off at the slot
  const ink = (pts, L) => {
    let d = "", run = [];
    for (const [x, b] of pts) { if (L - b > 2) run.push(on(x, L - b)); else { d += open(run); run = []; } }
    return d + open(run);
  };
  const dense = (pts) => pts.flatMap((a, i) => (i ? Array.from({ length: 10 }, (_, k) => [lerp(pts[i - 1][0], a[0], (k + 1) / 10), lerp(pts[i - 1][1], a[1], (k + 1) / 10)]) : [a]));
  const ring = (x, b, r) => Array.from({ length: 49 }, (_, i) => [x + r * Math.cos(i * Math.PI / 24), b + r * Math.sin(i * Math.PI / 24)]);
  const FRAME = dense([[X0 + 4, 80], [X0 + 4, 4], [X1 - 4, 4], [X1 - 4, 80]]);
  const HILLS = dense([[X0 + 4, 14], [X0 + 16, 30], [X0 + 25, 18], [X0 + 36, 36], [X1 - 4, 12]]), SUN = ring(X0 + 17, 46, 8);
  const LOW = dense([[X0 + 4, 9], [X0 + 22, 13], [X0 + 34, 9], [X1 - 4, 8]]);
  function draw() {
    for (const r of rolls) if (r.sp.x !== r.last) shift(r.el, r.last = r.sp.x, 0, 0);
    if (out.x === last) return;
    const L = last = out.x, ss = cum.filter((c) => c < L).concat(L);
    sheet.setAttribute("d", poly(ss.map((s) => on(X0, s)).concat(ss.map((s) => on(X1, s)).reverse())));
    art.setAttribute("d", ink(HILLS, L) + ink(SUN, L));
    art2.setAttribute("d", ink(FRAME, L) + ink(LOW, L));
    edge.setAttribute("d", seg(on(X0 + 0.5, L), on(X1 - 0.5, L)));
    const t = (L - 10) / 72, y = 42 + 44 * t, [r, i] = rings(12, y - 4, 19.5, y + 4, 1.2, 0.8), c = 34 + ((L * 1.7) % 96 > 48 ? 96 - ((L * 1.7) % 96) : (L * 1.7) % 96);
    put(head, prism(P, (q) => q.nu + q.nv > 0, r, i, 24, 30));
    knob.setAttribute("d", poly(hull(circ(2, 20).flatMap((q) => [P(15.8 + q.u, y + q.v, 30), P(15.8 + q.u, y + q.v, 33)]))));
    car.setAttribute("d", fy(28, c - 4, 32.6, c + 4, 37, 0.8));
  }
  const B = register(stage, (dt) => { let m = stepS(out, dt); for (const r of rolls) if (stepS(r.sp, dt)) m = true; draw(); return m; });
  bag.add(B.unregister);
  function aim(p) {
    out.t = p ? REST + clamp((unproj(C, p[0], p[1], 0)[1] - 8) / 62, 0.2, 1) * (FULL * reach - REST + 16) : REST;
    for (const r of rolls) r.sp.t = p ? 12 * reach * clamp(1.5 - Math.hypot(p[0] - r.mid[0], p[1] - r.mid[1]) / 180, 0.35, 1) : 0;
    read.textContent = p ? Math.round(out.t * 2.5) + " cm" : "rest";
    B.wake();
  }
  draw(); aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "printshop",
  means: "A print shop: the pointer draws a wide print out of the printer and along the floor while the cutter runs its rail.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.9, 1],
  tour: [[230, 190], [200, 215], [170, 235], null],
  mount,
});

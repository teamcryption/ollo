/**
 * Bank branch: a two-wall banking hall with three glazed teller windows, a
 * queue line of posts and ropes, and a round vault in the side wall. The
 * pointer pulls the vault door about its hinge, from shut, wheel outward, to
 * wide open on the deposit boxes. At rest it stands open, bright. The slider
 * is how quickly the heavy door follows.
 *
 * The pattern: a continuous aim on one hinge (a spring); the hit is the angle
 * about the hinge on a fixed plane at the door's middle height.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings,
  rrect, seg, unproj, spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

// the run of a far rim that shows through the near one
const inside = (pg, [x, y]) => pg.reduce((c, a, i) => { const b = pg[(i + 1) % pg.length]; return (a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0] ? !c : c; }, false);
const through = (near, far) => { const n = far.length, k = far.findIndex((q, i) => inside(near, q) && !inside(near, far[(i + n - 1) % n])); if (k < 0) return ""; const o = []; for (let i = 0; i < n && inside(near, far[(k + i) % n]); i++) o.push(far[(k + i) % n]); return o.length > 1 ? open(o) : ""; };
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The room's camera and its few builders: boxes, rounds, pills, marks on a wall. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 20).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const pill = (a, b, r, r1 = r) => poly(hull(ball(a, r).concat(ball(b, r1))));
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { C, P, g, line, box, cyl, pill, fy };
}
const R = 27, HY = 17, ZC = 33, T = 8, REST = 78;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, line, box, cyl, pill, fy } = kit(svg, 1.76, 120, 92, 76);

  // the vault's mouth: a steel ring, a tunnel, and the boxes at its end
  const mouth = (r, x) => circ(r, 56).map((q) => P(x, HY + R + q.u, ZC + q.v));
  line(g, poly(mouth(R + 4.5, 0)), "sil");
  line(g, poly(mouth(R + 1.5, 0)), "");
  line(g, through(mouth(R + 1.5, 0), mouth(R + 1.5, -5)));
  for (let r = -3; r < 3; r++) for (let c = -2; c < 2; c++) {
    const u = c * 10.4 + 1.6, v = r * 7.6 + 2, w = 9, h = 6.2;
    if ([[u, v], [u + w, v], [u, v + h], [u + w, v + h]].some(([a, b]) => Math.hypot(a, b) > R - 1 || Math.hypot(a - 5, b - 4) > R)) continue;
    line(g, poly(rrect(HY + R + u, ZC + v, HY + R + u + w, ZC + v + h, 0.8, 3).map((q) => P(0, q.u, q.v))), "");
    line(g, seg(P(0, HY + R + u + 3, ZC + v + 3), P(0, HY + R + u + 6, ZC + v + 3)));
  }

  // the tellers: a counter, three glazed windows under one head
  box(g, 38, 0, 118, 18, 0, 25, 1.4);
  for (const x of [42, 68, 94]) line(g, fy(18, x, 4, x + 20, 20, 1));
  box(g, 36, 0, 120, 21, 25, 27.6, 1.4);
  box(g, 38, 12, 118, 16, 27.6, 66, 0.8);
  for (const x of [41, 67, 93]) {
    line(g, fy(16, x, 29, x + 22, 63, 2), "");
    const a = Array.from({ length: 17 }, (_, i) => { const t = (i / 16) * Math.PI; return P(x + 11 + 6 * Math.cos(t), 16, 38 + 6 * Math.sin(t)); });
    line(g, open([P(x + 17, 16, 29), ...a, P(x + 5, 16, 29)]), "nf");
    line(g, poly(circ(2.6, 20).map((q) => P(x + 11 + q.u, 16, 54 + q.v))));
  }
  box(g, 37, 10, 119, 18, 66, 71, 1);

  // the door, redrawn as it turns
  for (const z of [ZC - 13, ZC + 13]) cyl(g, 2, HY - 2, 2.6, z - 4, z + 4, 0.5);
  const dg = mk("g", {}, g);
  const bolts = Array.from({ length: 10 }, () => line(dg, "", ""));
  const body = line(dg, "", "sil hi"), rim = line(dg, ""), inner = line(dg, "", ""), marks = line(dg, "", "nf"), hub = line(dg, "", "");
  const sw = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function door() {
    const a = (sw.x * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    // along the door from its hinge, out of its front, and up
    const q = (u, d, v) => P((R + u) * s + d * c, HY + (R + u) * c - d * s, ZC + v);
    const ring = (r, d) => circ(r, 48).map((e) => q(e.u, d, e.v));
    const shut = c - s > 0, f = shut ? T : 0;
    bolts.forEach((b, i) => { const t = (i / 10) * 2 * Math.PI + 0.31, x = Math.cos(t), y = Math.sin(t); b.setAttribute("d", pill([(R + x * (R - 3)) * s + T / 2 * c, HY + (R + x * (R - 3)) * c - T / 2 * s, ZC + y * (R - 3)], [(R + x * (R + 2)) * s + T / 2 * c, HY + (R + x * (R + 2)) * c - T / 2 * s, ZC + y * (R + 2)], 1.5)); });
    body.setAttribute("d", poly(hull(ring(R, 0).concat(ring(R - 0.6, T)))));
    rim.setAttribute("d", poly(ring(R - 1.8, f)));
    inner.setAttribute("d", poly(ring(R - 7, f)));
    const n = shut ? 5 : 8, r0 = shut ? 3 : 6, r1 = shut ? 13 : R - 7;
    let d = shut ? poly(ring(11, T)) : "";
    for (let i = 0; i < n; i++) { const t = (i / n) * 2 * Math.PI + 0.3; d += seg(q(r0 * Math.cos(t), f, r0 * Math.sin(t)), q(r1 * Math.cos(t), f, r1 * Math.sin(t))); }
    marks.setAttribute("d", d);
    hub.setAttribute("d", poly(ring(r0, f)));
  }

  // the queue line: posts and sagging ropes, two lanes
  const rope = (a, b) => line(g, open(Array.from({ length: 13 }, (_, i) => { const t = i / 12; return P(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 17 - 20 * t * (1 - t)); })), "nf sil");
  const post = ([x, y]) => { cyl(g, x, y, 4, 0, 1.6); cyl(g, x, y, 1.1, 1.6, 18, 0); cyl(g, x, y, 1.9, 18, 20.4, 0.5); };
  for (const y of [50, 76]) {
    const row = [56, 82, 108].map((x) => [x, y]);
    row.forEach((p, i) => { if (i) rope(row[i - 1], p); });
    row.forEach(post);
  }

  const B = register(stage, (dt) => { const m = stepS(sw, dt); if (sw.x !== last) { last = sw.x; door(); } return m; });
  bag.add(B.unregister);
  function aim(p) {
    if (p) { const [x, y] = unproj(C, p[0], p[1], ZC); sw.t = clamp((Math.atan2(x + 6, y - HY) * 180) / Math.PI - 8, 0, 112); } else sw.t = REST;
    read.textContent = p ? Math.round(sw.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sw.k = 100 * v; sw.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "bankbranch",
  means: "A bank branch cut open: the round vault door swings on its hinge to follow the pointer, from shut to wide open.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[110, 150], [160, 210], [250, 150], null],
  mount,
});

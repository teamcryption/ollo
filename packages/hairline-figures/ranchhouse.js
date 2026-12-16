/**
 * Ranch house: a long low house with a deep porch, a stone chimney, a gabled
 * garage at its near end and a corral fence along the yard. The higher the
 * pointer, the further the garage door rolls up, and the car noses out under
 * it. At rest the door is a hand off the ground, bright. The slider is how far
 * it may open.
 *
 * The pattern: one spring read two ways, the door first and the car after it;
 * the pointer is read by its own height on the plate, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, run, seg,
  spring, stepS, disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

/** The scene's camera and its few builders: boxes, rounds, extrusions, roofs, marks on a face. */
function kit(svg, S, pts, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, pts, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, (x1 - x0) * 0.3, (y1 - y0) * 0.3));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cyl = (p, x, y, r, z0, z1) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), r > 2 ? disc(x, y, r - 0.8) : null, z0, z1)); return s; };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v)));
  // world points as an open line, as a rounded face, and as the rounded hull of a solid
  const path = (...q) => open(q.map((a) => P(...a)));
  const soft = (v, r) => poly(fillet(v, Array(v.length).fill(r), 3));
  const face = (q, r = 1.5) => soft(q.map((a) => P(...a)), r);
  const block = (q, r = 2) => soft(hull(q.map((a) => P(...a))), r);
  // a convex outline in x and z, rounded, pulled from y0 to y1
  const ext = (p, prof, y0, y1, r = 2, b = 1) => {
    const v = fillet(prof, Array(prof.length).fill(r), 5), n = v.length, s = solid(p);
    const cx = v.reduce((a, q) => a + q[0], 0) / n, cz = v.reduce((a, q) => a + q[1], 0) / n;
    const ring = v.map((q, i) => {
      const a = v[(i + n - 1) % n], c = v[(i + 1) % n], d = Math.hypot(q[0] - cx, q[1] - cz);
      let nu = c[1] - a[1], nv = a[0] - c[0];
      if (nu * (q[0] - cx) + nv * (q[1] - cz) < 0) { nu = -nu; nv = -nv; }
      return { u: q[0] - (q[0] - cx) / d * b, v: q[1] - (q[1] - cz) / d * b, nu, nv };
    });
    put(s, {
      sil: poly(hull(v.flatMap((q) => [P(q[0], y0, q[1]), P(q[0], y1, q[1])]))),
      crease: open(run(ring, (q) => 0.612 * q.nu + 0.5 * q.nv > 0).map((q) => P(q.u, y1, q.v))),
    });
    return s;
  };
  return { C, P, front, g, line, box, disc, cyl, fy, fx, path, face, block, ext };
}
const F = 68, GX = 124, OX0 = 108, OX1 = 140, TOP = 24, REST = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, line, box, cyl, fy, fx, path, face, block } = kit(svg, 1.75, [[-6, 100, -4], [154, -2, -4], [154, 100, -4], [-6, -2, -4], [30, 30, 62]], 166);
  let reach = value;
  box(g, -6, -2, 154, 100, -4, 0, 5, 1.4);
  const tree = (x, y, r, h) => { cyl(g, x, y, 1.3, 0, h); const c = P(x, y, h + r * 0.8); line(g, poly(circ(r * 1.75, 40).map((q) => [c[0] + q.u, c[1] + q.v])), "sil"); line(g, open(Array.from({ length: 9 }, (_, i) => { const a = -0.9 + i * 0.16; return [c[0] + r * 1.4 * Math.cos(a), c[1] + r * 1.4 * Math.sin(a)]; }))); };
  tree(12, 6, 10, 26);
  // the long house: wall, door, windows, porch floor
  box(g, 6, 14, 110, 48, 0, 30);
  box(g, 4, 46, 104, 58, 0, 2.4);
  for (const [x, w] of [[12, 18], [60, 12], [78, 18]]) { line(g, fy(48, x, 4, x + w, 20), "sil"); line(g, path([x + w / 2, 48, 4], [x + w / 2, 48, 20])); }
  line(g, fy(48, 40, 2.4, 51, 21), "sil");
  line(g, fy(48, 42, 5, 49, 11), "");
  // two chairs' worth of porch swing, and the posts
  box(g, 80, 51, 94, 56, 7, 8.6, 1); box(g, 80, 51, 94, 52.4, 8.6, 14, 0.6);
  for (const x of [6, 30, 54, 78]) box(g, x, 54.5, x + 2, 56.5, 2.4, 29, 0.5, 0);
  // the long roof: far slope, near slope running on over the porch
  const X0 = 2, X1 = 124, Z = 47;
  line(g, block([[X0, 10, 30], [X1, 10, 30], [X0, 31, Z], [X1, 31, Z], [X0, 59, 30], [X1, 59, 30], [X0, 59, 28], [X1, 59, 28]], 1.6), "sil");
  line(g, path([X0 + 1, 31.6, Z - 0.6], [X1, 31.6, Z - 0.6]));
  line(g, path([X0 + 1, 58, 30.4], [X1, 58, 30.4]));
  for (const y of [38, 45, 52]) line(g, path([X0 + 2, y, Z - (y - 31) * 0.607], [X1, y, Z - (y - 31) * 0.607]));
  // the chimney over the near slope
  box(g, 26, 33, 36, 42, 37, 58, 1);
  box(g, 24.8, 31.8, 37.2, 43.2, 58, 61, 1.2);
  box(g, 28.5, 35, 33.5, 40, 61, 64, 1);

  // the garage: side wall, then what the open door shows, then its front
  box(g, 102, 12, 146, F, 0, 28);
  line(g, fy(F, OX0, 0, OX1, TOP, 0.6), "");
  line(g, path([OX0, F, 11], [OX1, F, 11]));
  const car = mk("g", {}, g), body = solid(car), cabin = solid(car), lampIn = line(car, "", ""), door = line(g, "", "sil hi"), slats = line(g, "");
  // the side wall again, over whatever the car showed past it
  line(g, face([[146, 12, 0], [146, F, 0], [146, F, 28], [146, 12, 28]], 0.8), "sil");
  line(g, fx(146, 24, 9, 48, 20), "sil"); line(g, path([146, 36, 9], [146, 36, 20])); line(g, path([146, 24, 14.5], [146, 48, 14.5]));
  const gable = (y) => [[102, y, 0], [OX0, y, 0], [OX0, y, TOP], [OX1, y, TOP], [OX1, y, 0], [146, y, 0], [146, y, 28], [GX, y, 43], [102, y, 28]];
  line(g, face(gable(F), 0.8), "sil");
  line(g, path([OX0 - 2, F, 0], [OX0 - 2, F, TOP + 2], [OX1 + 2, F, TOP + 2], [OX1 + 2, F, 0]));
  mk("path", { class: "sil", d: poly(circ(3.6, 24).map((q) => P(GX + q.u, F, 34 + q.v))) }, g);
  // its roof: the far slope's edge, the near slope
  line(g, face([[98, F + 3, 26], [GX, F + 3, 45.2], [150, F + 3, 26], [150, F + 3, 23.6], [GX, F + 3, 42.6], [98, F + 3, 23.6]], 0.8), "sil");
  line(g, face([[GX, 8, 45.2], [GX, F + 3, 45.2], [150, F + 3, 26], [150, F + 3, 23.6], [150, 8, 23.6], [150, 8, 26]], 1), "sil");
  line(g, path([150, 9, 26], [150, F + 3, 26], [GX, F + 3, 45.2]));
  for (const t of [0.27, 0.5, 0.73]) line(g, path([GX + 26 * t, 9, 45.2 - 19.2 * t], [GX + 26 * t, F + 2, 45.2 - 19.2 * t]));
  // the drive, the corral fence along the yard with its gate open
  for (const x of [106, 142]) line(g, path([x, F + 3, 0], [x, 98, 0]));
  // the trough inside it
  box(g, 34, 71, 58, 79, 0, 6, 1.5);
  line(g, face([[36, 72.8, 6], [56, 72.8, 6], [56, 77.2, 6], [36, 77.2, 6]], 2), "");
  const rail = (a, b) => { for (const z of [5.5, 11]) line(g, block([[...a, z], [...b, z], [...a, z + 2], [...b, z + 2]], 0.6), "sil"); };
  const post = (x, y) => box(g, x - 1.2, y - 1.2, x + 1.2, y + 1.2, 0, 15, 0.6, 0);
  for (let i = 0; i < 4; i++) { rail([4 + i * 23, 93], [27 + i * 23, 93]); }
  for (let i = 0; i < 5; i++) post(4 + i * 23, 93);
  rail([96, 74], [96, 93]); post(96, 74); post(96, 93);

  // the part of the car already out of the door is painted again, over the wall
  const out = mk("g", {}, g), nose2 = [0, 1].map(() => ({ mask: line(out, "", "fo"), sil: line(out, "", "sil"), cr: line(out, "") })), lampOut = line(out, "", "");
  const emerge = (o, ring, inner, z0, z1) => {
    const cut = (r) => r.filter((q) => q.v > F), far = cut(ring);
    if (!far.length) { for (const e of [o.mask, o.sil, o.cr]) e.setAttribute("d", ""); return; }
    const xs = ring.map((q) => q.u), seam = [Math.min(...xs), Math.max(...xs)].flatMap((x) => [P(x, F, z0), P(x, F, z1)]);
    const v = hull([...seam, ...[z0, z1].flatMap((z) => ringAt(P, far, z))]), on = (a) => seam.some((b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01);
    o.mask.setAttribute("d", poly(v));
    // no line where the car is only cut by the door's plane
    o.sil.setAttribute("d", v.map((a, i) => { const b = v[(i + 1) % v.length]; return on(a) && on(b) ? "" : seg(a, b); }).join(""));
    o.cr.setAttribute("d", open(ringAt(P, cut(run(inner, near)), z1)));
  };

  const near = (q) => q.nu + q.nv > 0, h = spring(REST);
  let last = NaN;
  const draw = () => {
    if (h.x === last) return;
    last = h.x;
    const z = clamp(h.x, 0, TOP - 2.5), nose = F - 5 + 33 * clamp((z - 13.6) / 7.4, 0, 1);
    door.setAttribute("d", fy(F - 0.1, OX0, z, OX1, TOP + 1, 0.6));
    slats.setAttribute("d", [4.6, 9.2, 13.8, 18.4].filter((k) => z + k < TOP).map((k) => path([OX0 + 1, F, z + k], [OX1 - 1, F, z + k])).join(""));
    const [a, b] = rings(116, nose - 34, 134, nose, 3, 1), [c, d] = rings(117.5, nose - 30, 132.5, nose - 11, 3, 1);
    put(body, prism(P, near, a, b, 1.6, 8.4));
    put(cabin, prism(P, near, c, d, 8.4, 13.4));
    emerge(nose2[0], a, b, 1.6, 8.4);
    emerge(nose2[1], c, d, 8.4, 13.4);
    lampIn.setAttribute("d", nose > F ? "" : lamps(nose));
    lampOut.setAttribute("d", nose > F ? lamps(nose) : "");
  };
  const lamps = (nose) => (fy(nose, 118, 4.6, 121.4, 7, 1) + fy(nose, 128.6, 4.6, 132, 7, 1) + (Math.abs(nose - 11 - F) < 11 ? "" : fy(nose - 11, 119, 9, 131, 12.6, 0.8)));
  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim(p) {
    h.t = p ? lerp(8, TOP - 2.5, clamp((240 - p[1]) / 50, 0, 1)) * reach : REST;
    read.textContent = p ? Math.round(h.t * 10) + " cm" : "rest";
    B.wake();
  }
  draw();
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "ranchhouse",
  means: "A ranch house with a deep porch and a corral: raise the pointer and the garage door rolls up and the car noses out.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.95, 1],
  tour: [[238, 222], [238, 205], [238, 185], null],
  mount,
});

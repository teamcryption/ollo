/**
 * Green screen studio: a seamless cove that curves from wall to floor, dotted
 * with tracking marks, a step and a block standing on it, a soft light at
 * each side. A camera crane reaches in from the front. The pointer's height
 * booms the crane: the arm tips on its post, the camera at its end stays
 * level. At rest the arm hangs low, the camera bright. The slider is how high
 * the boom may go.
 *
 * The pattern: one continuous angle, a spring; the hit is on the arm's own
 * upright plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, rrect, seg, spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The scene's slab, its two back walls when H is given, and the few builders. X(x), Y(y), Z(z) are the flat planes. */
function kit(svg, S, W, D, H, top = H, T = 4) {
  const C = Cam(45, 0.5, S), t = H ? T : 0;
  fit(C, [[-t, D, -4], [W, -t, -4], [W, D, -4], [-t, -t, top], [-t, D, H], [W, -t, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const X = (x) => (u, v) => P(x, u, v), Y = (y) => (u, v) => P(u, y, v), Z = (z) => (u, v) => P(u, v, z);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const rect = (M, a, b, c, d, r = 0.8) => poly(rrect(a, b, c, d, r, 4).map((q) => M(q.u, q.v)));
  const path = (M, ...pts) => open(pts.map((q) => M(q[0], q[1])));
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
  // a round bar between two world points
  const rod = (p, a, b, r = 0.8, cls = "sil") => line(p, poly(hull([a, b].flatMap((q) => { const c = P(...q); return circ(r * S, 12).map((k) => [c[0] + k.u, c[1] + k.v]); }))), cls);
  // a convex solid from its corners, rounded
  const block = (p, pts, r = 1.6, cls = "sil") => { const h = hull(pts.map((q) => P(...q))); return line(p, poly(fillet(h, h.map(() => r), 4)), cls); };
  // a flat outline given a thickness: each edge from the near copy or the far one, by the side it faces
  const slab = (p, Mn, Mf, pts, r = 2) => {
    const at = (M) => fillet(pts.map((q) => M(q[0], q[1])), pts.map(() => r), 4);
    const a = at(Mn), b = at(Mf), v = [a[0][0] - b[0][0], a[0][1] - b[0][1]];
    const area = a.reduce((s, q, i) => { const n = a[(i + 1) % a.length]; return s + q[0] * n[1] - n[0] * q[1]; }, 0);
    let crease = "";
    const out = a.flatMap((q, i) => {
      const j = (i + 1) % a.length, n = ((a[j][1] - q[1]) * v[0] - (a[j][0] - q[0]) * v[1]) * Math.sign(area);
      if (n > 0) return [q, a[j]];
      crease += seg(q, a[j]);
      return [b[i], b[j]];
    }), s = solid(p);
    put(s, { sil: poly(out), crease });
    return s;
  };
  box(g, -t, -t, W, D, -4, 0, 3, 1.4);
  if (H) {
    const b = 0.9, i = T - b;
    put(solid(g), {
      sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
      crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
    });
  }
  // the pointer on an upright plane: [y, z] on x = x, or [x, z] on y = y
  const o = P(0, 0, 0), kx = P(1, 0, 0)[0] - o[0], ky = P(1, 0, 0)[1] - o[1], kz = o[1] - P(0, 0, 1)[1];
  const onX = (p, x) => { const y = x - (p[0] - o[0]) / kx; return [y, (o[1] + (x + y) * ky - p[1]) / kz]; };
  return { P, g, X, Y, Z, line, rect, path, box, cyl, rod, block, slab, onX };
}

const PX = 86, PY = 98, PZ = 36, LONG = 54, SHORT = 20, REST = -14;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, X, Y, Z, line, rect, path, box, cyl, rod, block, slab, onX } = kit(svg, 1.64, 122, 122, 0, 78);
  let top = value, over = null;

  // the cove: wall, sweep and floor in one sheet, held by a frame behind
  const R = 24, arc = Array.from({ length: 11 }, (_, i) => { const t = (i / 10) * Math.PI / 2; return [4 + R - R * Math.cos(t), 2 + R - R * Math.sin(t)]; });
  slab(g, X(98), X(2), [[1, 0], [1, 78], [4, 78], ...arc, [74, 2], [74, 0]], 0.6);
  const mark = (M, u, v, r = 1.9) => path(M, [u - r, v], [u + r, v]) + path(M, [u, v - r], [u, v + r]);
  for (const x of [14, 38, 62, 86]) line(g, mark(Y(4), x, 66) + mark(Y(4), x, 46) + mark(Z(2), x, 64));
  // the step and the block
  box(g, 18, 26, 48, 54, 2, 10, 2, 1.1);
  box(g, 22, 28, 40, 46, 10, 28, 2, 1.1);

  // a soft light: three legs, a post and a deep lamp head with its grid
  const light = (x, y, z) => {
    for (const q of [[-8, -5], [8, -5], [0, 9]]) rod(g, [x, y, 12], [x + q[0], y + q[1], 0.6], 0.7);
    rod(g, [x, y, 8], [x, y, z], 0.9);
    // the face looks at the cove, so we see the hood taper back to the lamp
    const big = (u, v) => [x + u * 11, y - 9, z + 3 + v * 14], wee = (u, v) => [x + u * 4.4, y + 5, z + 3 + v * 5.5];
    block(g, [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap((q) => [big(...q), wee(...q)]), 1.2);
    line(g, open([wee(-1, 1), wee(1, 1), wee(1, -1)].map((q) => P(...q))) + seg(P(...wee(1, 1)), P(...big(1, 1))), "nf");
  };
  light(110, 34, 48);
  light(12, 92, 46);

  // the crane: a wheeled base and its post, then the arm
  box(g, PX - 11, PY - 12, PX + 11, PY + 14, 3, 7, 2.4, 1.1);
  for (const y of [PY - 8, PY + 10]) rod(g, [PX + 10, y, 3.2], [PX + 12, y, 3.2], 2.8);
  cyl(g, PX, PY, 4, 7, 12); cyl(g, PX, PY, 2, 12, PZ - 3, 0);
  box(g, PX - 3, PY - 3.4, PX + 3, PY + 3.4, PZ - 5, PZ + 1, 1.2, 0);
  const arm = mk("g", {}, g), low = line(arm, "", "sil"), beam = line(arm, "", "sil"), hub = line(arm, "", "sil");
  const cam = mk("g", {}, g), hang = line(cam, "", "sil"), lens = solid(cam), body = solid(cam), face = line(cam, "");
  const wt = mk("g", {}, g), w1 = line(wt, "", "sil"), w2 = line(wt, "");
  const ringX = (x, y, z, r) => circ(r, 24).map((q) => P(x, y + q.u, z + q.v));
  const [bb, bi] = rings(-5.6, -9, 5.6, 9, 1.6, 0.9), [lb] = rings(-3.4, -15.5, 3.4, -9, 1, 0.4), at = (r, y) => r.map((q) => ({ ...q, u: q.u + PX, v: q.v + y }));
  const front = (q) => q.nu + q.nv > 0;
  const bar = (dz, a, b, r, c, s) => poly(hull([[a, dz], [b, dz]].flatMap(([l, h]) => { const q = P(PX, PY - l * c, PZ + l * s + h); return circ(r * 1.64, 12).map((k) => [q[0] + k.u, q[1] + k.v]); })));

  let last = NaN;
  function draw(a) {
    last = a;
    const c = Math.cos(rad(a)), s = Math.sin(rad(a)), y = PY - LONG * c, z = PZ + LONG * s, wy = PY + SHORT * c, wz = PZ - SHORT * s;
    low.setAttribute("d", bar(-4.5, 0, LONG, 0.6, c, s));
    beam.setAttribute("d", bar(0, -SHORT, LONG, 1.5, c, s));
    hub.setAttribute("d", poly(hull([...ringX(PX - 3, PY, PZ, 3.6), ...ringX(PX + 3, PY, PZ, 3.6)])) + poly(ringX(PX + 3, PY, PZ, 1.5)));
    hang.setAttribute("d", poly(hull([z, z - 7].flatMap((h) => { const q = P(PX, y, h); return circ(2.6, 12).map((k) => [q[0] + k.u, q[1] + k.v]); }))));
    put(body, prism(P, front, at(bb, y), at(bi, y), z - 19, z - 6));
    put(lens, prism(P, front, at(lb, y), null, z - 16.4, z - 8.6));
    face.setAttribute("d", rect(X(PX + 5.6), y - 5.4, z - 16.6, y + 5, z - 9.4, 0.8));
    w1.setAttribute("d", poly(hull([...ringX(PX - 5, wy, wz, 6), ...ringX(PX + 5, wy, wz, 6)])));
    w2.setAttribute("d", poly(ringX(PX + 5, wy, wz, 4.8)) + poly(ringX(PX + 5, wy, wz, 1.4)));
  }
  const ang = spring(REST);
  const B = register(stage, (dt) => {
    const m = stepS(ang, dt);
    if (ang.x !== last) draw(ang.x);
    return m;
  });
  bag.add(B.unregister);
  body.sil.classList.add("hi");
  function aim(p) {
    over = p;
    if (p) { const [y, z] = onX(p, PX); ang.t = clamp(Math.atan2(z - PZ, Math.max(6, PY - y)) * 180 / Math.PI, REST - 4, top); } else ang.t = REST;
    read.textContent = p ? Math.round(ang.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; aim(over); }, destroy: bag.dispose };
}

hairline({
  name: "greenscreenstudio",
  means: "A green screen cove with its lights: the camera crane booms up to follow the height of the pointer.",
  rules: [1, 3, 5, 8],
  range: [18, 44, 50],
  tour: [[230, 145], [230, 125], [232, 110], null],
  mount,
});

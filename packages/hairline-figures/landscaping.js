/**
 * Landscaped garden: a rounded plot with a stepping-stone path curving to a
 * pergola, a pond with a lily pad, a tree in the far corner and four beds.
 * The beds rise toward the pointer and bloom: the one under it stands full
 * height with its flowers open, bright, and the others by how near they are.
 * At rest the long bed on the left is up and in flower. The slider is how far
 * the reach spreads.
 *
 * The pattern: a falloff over a field (terrain); the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** The camera and a few builders: boxes, round things, panes and L-shaped tops. */
function kit(svg, S, ext, cy = 164) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const W3 = (pts) => pts.map((q) => P(...q));
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const pane = (pts, r = 1) => poly(fillet(W3(pts), pts.map(() => r * S), 3));
  const rod = (pts) => open(W3(pts));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8, s = solid(p)) => {
    const [a, i] = rings(x0, y0, x1, y1, r, b || 0.5);
    put(s, prism(P, front, a, b ? i : null, z0, z1));
    return s;
  };
  const at = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cyl = (p, x, y, r, z0, z1, b = 0.8, s = solid(p)) => { put(s, prism(P, front, at(x, y, r), b ? at(x, y, r - b) : null, z0, z1)); return s; };
  return { C, P, g, W3, line, pane, rod, box, at, cyl };
}
const SX = 124, SY = 104, HMAX = 9, REST = 0;
const BEDS = [[44, 14, 19, 7.5, "cup"], [16, 58, 10, 23, "ball"], [106, 50, 12, 8, "disc"], [62, 94, 14, 7, "cup"]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const { C, P, g, W3, line, pane, rod, box, at, cyl } = kit(svg, 1.78, [[-2, -2, 0], [SX, SY, -4], [SX, -2, -4], [-2, SY, -4], [12, 14, 62], [6, 40, 30]], 160);
  const front = facing(C);
  const ell = (cx, cy, rx, ry, n = 36) => circ(1, n).map((q) => ({ ...q, u: cx + q.u * rx, v: cy + q.v * ry }));
  put(solid(g), prism(P, front, rrect(0, 0, SX, SY, 16, 14), rrect(1.4, 1.4, SX - 1.4, SY - 1.4, 14.6, 14), -4, 0));

  // the stepping stones along a curve to the pergola, and the pond with its stone rim
  const bz = (t) => { const s = 1 - t; return [s * s * s * 28 + 3 * s * s * t * 30 + 3 * s * t * t * 70 + t * t * t * 86, s * s * s * 103 + 3 * s * s * t * 70 + 3 * s * t * t * 66 + t * t * t * 36]; };
  for (let k = 0; k < 8; k++) { const [x, y] = bz((k + 0.4) / 8); line(g, poly(ringAt(P, ell(x, y, 4.6, 3.6, 20), 0.6)), ""); }
  line(g, poly(ringAt(P, ell(98, 78, 16, 12.5, 40), 1.2)), "");
  line(g, poly(ringAt(P, ell(98, 78, 12.6, 9.4, 40), 1.2)));
  line(g, rod([[90, 76, 1], [96, 79, 1]]) + rod([[100, 72, 1], [107, 75, 1]]), "nf lo");
  line(g, poly(ringAt(P, ell(102, 82, 3.4, 3, 18), 1.2)), "");

  // the tree in the far corner: trunk and a round crown
  cyl(g, 13, 14, 2, 0, 28, 0);
  const crown = [];
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; crown.push(...ringAt(P, ell(13, 14, 14 * Math.sin(a) + 0.5, 14 * Math.sin(a) + 0.5, 28), 40 - 16 * Math.cos(a))); }
  line(g, poly(hull(crown)), "sil");

  // a bed: its kerb rising, and its plants; drawn in depth order around the pergola
  const beds = BEDS.map(([cx, cy, rx, ry, kind], i) => {
    const grp = mk("g", {}, g), s = solid(grp), pl = line(grp, "", "nf"), fl = line(grp, "", "");
    const spots = [[0, 0]];
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + i; spots.push([Math.cos(a) * 0.58, Math.sin(a) * 0.58]); }
    spots.sort((a, b) => a[0] * rx + a[1] * ry - b[0] * rx - b[1] * ry);
    return { i, cx, cy, rx, ry, kind, grp, s, pl, fl, spots, h: spring(i === 1 ? 1 : REST), last: NaN };
  });
  function draw(b, t) {
    if (t === b.last) return;
    b.last = t;
    const h = 1.5 + HMAX * t;
    put(b.s, prism(P, front, ell(b.cx, b.cy, b.rx, b.ry), ell(b.cx, b.cy, b.rx - 1.4, b.ry - 1.4), 0, h));
    let stems = "", flowers = "";
    for (const [u, v] of b.spots) {
      const x = b.cx + u * b.rx, y = b.cy + v * b.ry, top = h + 4 + 17 * t, r = 0.9 + 2.6 * t;
      stems += rod([[x, y, h], [x, y, top]]) + rod([[x, y, h + 3], [x + 2.2, y - 0.4, h + 5 + 3 * t]]);
      const ring = (rr, z) => ringAt(P, at(x, y, rr, 14), z);
      if (b.kind === "disc") flowers += poly(ring(r * 1.2, top));
      else if (b.kind === "ball") flowers += poly(hull([...ring(r * 0.7, top - r * 0.8), ...ring(r, top), ...ring(r * 0.7, top + r * 0.8)]));
      else flowers += poly(hull([...ring(r * 0.4, top - r * 0.9), ...ring(r, top + r * 0.5)]));
    }
    b.pl.setAttribute("d", stems);
    b.fl.setAttribute("d", flowers);
  }

  // the pergola: back posts, the bench under it, front posts, beams and rafters
  const perg = mk("g", {}, g);
  beds[0].grp.after(perg);
  for (const [x, y] of [[74, 8], [110, 8]]) box(perg, x - 1.4, y - 1.4, x + 1.4, y + 1.4, 0, 44, 0.6, 0);
  box(perg, 80, 10, 104, 16, 10, 12, 0.8, 0.6); box(perg, 80, 9, 104, 10.6, 12, 20, 0.6, 0);
  for (const x of [82, 102]) box(perg, x - 1, 11, x + 1, 15, 0, 10, 0.4, 0);
  for (const [x, y] of [[74, 32], [110, 32]]) box(perg, x - 1.4, y - 1.4, x + 1.4, y + 1.4, 0, 44, 0.6, 0);
  for (const y of [8, 32]) box(perg, 70, y - 1, 114, y + 1, 44, 47, 0.5, 0);
  for (let x = 72; x <= 112; x += 5) box(perg, x - 0.8, 4, x + 0.8, 36, 47, 49.4, 0.4, 0);

  const B = register(stage, (dt) => {
    let m = false;
    for (const b of beds) { if (stepS(b.h, dt)) m = true; draw(b, clamp(b.h.x, 0, 1.05)); }
    return m;
  });
  bag.add(B.unregister);

  let act = -2;
  function aim(p) {
    let best = 1, bd = 0;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 4);
      const fall = (r) => (r < 0 ? 1 : Math.max(0.12, Math.exp(-(r * r) / (2 * (14 + 40 * reach) ** 2))));
      beds.forEach((b) => {
        const r = (Math.hypot((x - b.cx) / b.rx, (y - b.cy) / b.ry) - 1) * Math.min(b.rx, b.ry);
        b.h.t = fall(r);
        if (b.h.t > bd) { bd = b.h.t; best = b.i; }
      });
    } else beds.forEach((b) => { b.h.t = b.i === 1 ? 1 : REST; });
    if (best !== act) { beds.forEach((b) => b.s.sil.classList.toggle("hi", b.i === best)); act = best; }
    read.textContent = p ? Math.round((1.5 + HMAX * beds[best].h.t) * 4) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "landscaping",
  means: "A landscaped garden with a path, pond and pergola: the flower beds rise and bloom toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0, 0.4, 1],
  tour: [[147, 214], [258, 214], [135, 162], null],
  mount,
});

/**
 * Glassblowing studio: a domed furnace with its glory hole alight, a
 * gaffer's bench with the blowpipe lying across its two rails, and finished
 * vases cooling on a stand behind. The pointer is the breath: the further
 * along the pipe it goes, the wider and longer the vase on the end swells, while the
 * pipe rolls forward along the rails. At rest the gather is small and bright. The slider is how far it may swell.
 *
 * The pattern: one continuous value along x (terrain's spring); the hit is on
 * the rails' fixed plane.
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

const PZ = 31, X0 = 72;
// the vase's half-widths along its length, from the pipe: collar, neck, shoulder, belly, foot
const SHAPE = [[0, 0.26], [0.06, 0.34], [0.16, 0.3], [0.26, 0.4], [0.38, 0.74], [0.5, 0.96], [0.6, 1], [0.72, 0.92], [0.83, 0.74], [0.92, 0.52], [0.98, 0.27], [1, 0.08]];
const smooth = (pts) => pts.flatMap((p, i) => {
  const q = pts[i + 1], a = pts[i - 1] ?? p, b = pts[i + 2] ?? q;
  if (!q) return [p];
  return [0, 0.25, 0.5, 0.75].map((t) => [0, 1].map((k) => 0.5 * (2 * p[k] + (q[k] - a[k]) * t + (2 * a[k] - 5 * p[k] + 4 * q[k] - b[k]) * t * t + (3 * p[k] - a[k] - 3 * q[k] + b[k]) * t ** 3)));
});
const CURVE = smooth(SHAPE);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const S = 1.86, { C, P, front, g, line, path, box, cyl, ring, disc, tubeD, loop } = kit(svg, S, 130, 88, 62, false, 66);
  let reach = value;
  // the furnace: a drum on a plinth, its dome and chimney, the porch with the glory hole
  box(g, 1, 1, 53, 53, 0, 4, 4, 1.4);
  const c = P(27, 27, 26), dome = circ(23 * S, 72).filter((q) => q.v < 0).map((q) => [c[0] + q.u, c[1] + q.v]);
  const body = disc(27, 27, 23);
  line(g, poly(hull(body.map((q) => P(q.u, q.v, 4)).concat(dome))), "sil");
  cyl(g, 27, 27, 8, 49, 52, 1.2); cyl(g, 27, 27, 5.6, 52, 72, 1.2);
  const band = (z, r) => line(g, open(circ(r, 72).filter((q) => q.u + q.v > 2).sort((a, b) => (a.u - a.v) - (b.u - b.v)).map((q) => P(27 + q.u, 27 + q.v, z))));
  band(26, 23); band(40, 18.2);
  line(g, poly(hull(loop("x", 46, 27, 22, 13).concat(loop("x", 54, 27, 22, 13)))), "sil");
  line(g, poly(loop("x", 54, 27, 22, 11.6))); line(g, poly(loop("x", 54, 27, 22, 8)), "");
  const flame = line(g, "", "nf");

  // the cooling stand, its vases each turned to another shape
  box(g, 72, 5, 76, 25, 0, 15, 1, 0.5); box(g, 120, 5, 124, 25, 0, 15, 1, 0.5); box(g, 69, 2, 127, 28, 15, 19, 2, 1.2);
  const vase = (x, y, h, prof) => {
    const pr = smooth(prof), side = (s) => pr.map(([v, r]) => { const q = P(x, y, 19 + v * h); return [q[0] + s * r * S, q[1]]; });
    const oval = (z, r, a, b) => Array.from({ length: 21 }, (_, i) => { const t = a + (b - a) * i / 20, q = P(x, y, z); return [q[0] + r * S * Math.cos(t), q[1] + r * S * C.k * Math.sin(t)]; });
    const r0 = prof[0][1], r1 = prof.at(-1)[1];
    line(g, poly([...side(-1).reverse(), ...oval(19, r0, Math.PI, 0).map((q) => q), ...side(1), ...oval(19 + h, r1, 0, -Math.PI)]), "sil");
    line(g, poly(oval(19 + h, r1 - 0.8, 0, Math.PI * 2)));
  };
  vase(80, 14, 25, [[0, 4], [0.2, 6.6], [0.45, 7], [0.7, 4], [0.85, 2.8], [1, 4.4]]);
  vase(98, 15, 16, [[0, 4], [0.3, 7.6], [0.6, 8.4], [0.85, 7], [1, 6]]);
  vase(115, 15, 28, [[0, 5], [0.2, 5.6], [0.4, 4.4], [0.6, 2.4], [0.85, 2.2], [1, 3.6]]);

  // the gaffer's bench: two rails on legs, the seat between their near ends
  for (const x of [32, 62]) box(g, x, 46, x + 4, 50, 0, PZ - 6, 1, 0.5);
  box(g, 34, 54, 64, 80, 11, 15, 1.6, 1);
  for (const x of [32, 62]) { box(g, x, 78, x + 4, 82, 0, PZ - 6, 1, 0.5); box(g, x, 42, x + 4, 85, PZ - 6, PZ - 2, 1.4, 0.8); }
  const pipe = line(g, "", "sil"), grip = line(g, "", "sil"), glass = line(g, "", "sil hi"), ribs = line(g, "", "nf lo"), lip = line(g, "", "nf lo");

  const puff = spring(0);
  let last = NaN;
  function draw() {
    const t = puff.x;
    if (t === last) return;
    last = t;
    const PY = 50 + 22 * t, R = 8.4 + 11.6 * t, len = 24 + 32 * t, a = P(0, 0, 0), b = P(1, 0, 0), d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
    const side = (f) => CURVE.map(([v, r]) => { const q = P(X0 + v * len, PY, PZ); return [q[0] + n[0] * f * r * R * S, q[1] + n[1] * f * r * R * S]; });
    glass.setAttribute("d", poly([...side(1), ...side(-1).reverse()]));
    ribs.setAttribute("d", [-0.62, -0.1, 0.45].map((f) => open(side(f).slice(6, -2))).join(""));
    lip.setAttribute("d", open(loop("x", X0 + 0.15 * len, PY, PZ, 0.3 * R).filter((_, i) => i < 20)));
    pipe.setAttribute("d", tubeD([[14, PY, PZ], [X0 + 2, PY, PZ]], 1.5)); grip.setAttribute("d", tubeD([[14, PY, PZ], [24, PY, PZ]], 2.3));
    const w = 3.4 + 1.6 * t, h = 5 + 6 * t;
    flame.setAttribute("d", poly(fillet([[27 - w, 16], [27 - w * 1.1, 16 + h * 0.4], [27 + w * 0.2, 16 + h], [27 + w * 1.1, 16 + h * 0.45], [27 + w, 16]], [1, 3, 0.4, 3, 1], 4).map(([y, z]) => P(54, y, z))));
  }
  const B = register(stage, (dt) => { const m = stepS(puff, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim(p) {
    const t = p ? clamp((unproj(C, p[0], p[1], PZ)[0] - 14) / 80, 0.15, 1) * reach : 0;
    puff.t = t;
    read.textContent = p ? Math.round(8 + 22 * t) + " cm" : "rest";
    B.wake();
  }
  draw(); aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "glassblowing",
  means: "A glassblowing studio: the pointer is the breath, and the vase on the blowpipe swells the further along it goes.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[130, 150], [170, 172], [209, 193], null],
  mount,
});

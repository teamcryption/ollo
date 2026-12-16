/**
 * Dinosaur hall: the mounted skeleton of a long-necked dinosaur on a rounded
 * plinth, in a museum hall with tall arched windows. The neck sweeps up and
 * down, bone by bone, to carry the skull to the pointer, and the tail swings
 * the other way. At rest the head is raised, the skull bright. The slider is
 * how quickly the bones follow.
 *
 * The pattern: a continuous aim (a spring) shared along a chain of bones; the
 * hit is the angle about the neck's root on the skeleton's own fixed plane.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj,
  rings, rrect, seg, spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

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
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 20).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const pill = (a, b, r, r1 = r) => poly(hull(ball(a, r).concat(ball(b, r1))));
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { P, front, g, line, ball, pill, fx, fy };
}
const CX = 59, CY = 59, K = 1.16, REST = 64, NECK = [15, 38], TAIL = [-17, 35];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, front, g, line, ball, pill, fx, fy } = kit(svg, 1.8, 108, 108, 70);
  // the skeleton's own axes: s to the right of the screen, t toward the viewer, z up from the plinth
  const Q = (s, t, z) => [CX + ((s + t) * K) / Math.SQRT2, CY + ((t - s) * K) / Math.SQRT2, 7 + z * K];
  const at = (s, t, z) => P(...Q(s, t, z));
  const bone = (to, a, b, r, r1 = r, cls = "sil") => line(to, pill(Q(...a), Q(...b), r, r1), cls);

  // the tall arched windows, two to a wall
  const tall = (u0, u1, z0, z1, i, to) => {
    const r = (u1 - u0) / 2 - i, m = (u0 + u1) / 2;
    return poly([to(u0 + i, z0 + i), ...Array.from({ length: 19 }, (_, k) => { const a = Math.PI * (1 - k / 18); return to(m + r * Math.cos(a), z1 - r - i + r * Math.sin(a)); }), to(u1 - i, z0 + i)]);
  };
  for (const to of [(u, z) => P(0, u, z), (u, z) => P(u, 0, z)]) for (const u of [16, 62]) {
    line(g, tall(u, u + 28, 16, 62, 0, to), "");
    line(g, seg(to(u + 14, 18), to(u + 14, 60)));
  }

  // the plinth, a long rounded slab set across the hall
  const slab = (i) => rrect(-52 + i, -15 + i, 52 - i, 15 - i, 15 - i, 14).map((q) => ({ u: CX + ((q.u + q.v) * K) / Math.SQRT2, v: CY + ((q.v - q.u) * K) / Math.SQRT2, nu: (q.nu + q.nv) / Math.SQRT2, nv: (q.nv - q.nu) / Math.SQRT2 }));
  put(solid(g), prism(P, front, slab(0), slab(1.2), 0, 7));

  // legs: a thigh, a shin and a foot each, far pair first
  const leg = (t, pts, r) => {
    const l = mk("g", {}, g);
    bone(l, [pts[2][0] - 0.5, t, 1.2], [pts[2][0] + 4.6, t, 1], 1.7, 1.3);
    bone(l, [pts[1][0], t, pts[1][1]], [pts[2][0], t, pts[2][1]], r * 0.95, r * 0.8);
    bone(l, [pts[0][0], t, pts[0][1]], [pts[1][0], t, pts[1][1]], r * 1.15, r);
  };
  leg(-8, [[-11, 34], [-3, 19], [-5, 4]], 1.9);
  leg(-8, [[12, 31], [17, 18], [18, 4]], 1.7);
  const tailG = mk("g", {}, g);
  // far ribs, steel posts, spine, near ribs
  const rib = (s, side, cls) => {
    const len = 19 - Math.abs(s + 1) * 0.55, e = (w) => Array.from({ length: 13 }, (_, i) => { const a = i / 12, b = Math.sin(Math.PI * a); return at(s + 1.5 - 4 * a * a + w * b, side * 9 * Math.sin(Math.PI * Math.min(1, a * 0.85 + 0.06)), 38 - len * a); });
    return line(g, poly([...e(1), ...e(-1).reverse()]), cls);
  };
  const RIBS = [-9, -5, -1, 3, 7, 11];
  for (const s of RIBS) rib(s, -1, "lo");
  for (const s of [-13, 9]) bone(g, [s, 0, 0], [s, 0, 36], 0.7, 0.7, "");
  for (let i = 0; i <= 9; i++) { const u = i / 9, s = -17 + 32 * u, z = 36 + 3 * Math.sin(Math.PI * u) + 2 * u; bone(g, [s, 0, z], [s - 0.8, 0, z + 4.4], 1.5, 0.9, ""); bone(g, [s, 0, z], [s + 0.4, 0, z], 2.5); }
  for (const s of RIBS) rib(s, 1, "");
  const neckG = mk("g", {}, g);
  bone(g, [-19, 5, 38], [-8, 5, 37], 2.6, 2);
  bone(g, [9, 6, 41], [13, 8, 33], 1.8, 2.6);
  leg(8, [[-13, 35], [-7, 20], [-13, 4]], 2.2);
  leg(8, [[13, 32], [11, 18], [13, 4]], 2);

  // the neck, the tail and the skull, redrawn as they sweep
  const beads = (to, n) => Array.from({ length: n }, () => ({ fin: line(to, "", ""), b: line(to, "", "sil") }));
  const tail = beads(tailG, 18), neck = beads(neckG, 13);
  const skull = line(neckG, "", "sil hi"), jaw = line(neckG, "", "nf"), eye = line(neckG, "", "");
  const lay = (list, [s0, z0], step, r0, r1, dir, angle) => {
    let s = s0, z = z0, a = 0;
    list.forEach((o, i) => {
      const u = i / (list.length - 1), r = r0 + (r1 - r0) * u, d = r * step;
      a = (angle(u) * Math.PI) / 180;
      s += dir * d * Math.cos(a); z += d * Math.sin(a);
      const c = ball(Q(s, 0, z), r);
      o.b.setAttribute("d", poly(c));
      o.fin.setAttribute("d", pill(Q(s, 0, z), Q(s - dir * Math.sin(a) * r * 1.5, 0, z + Math.cos(a) * r * 1.5), r * 0.55, r * 0.35));
    });
    return [s, z];
  };
  const sw = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const f = sw.x;
    lay(tail, TAIL, 1.8, 2.3, 0.7, -1, (u) => -34 - (f - 40) * 0.12 + u * (26 + (70 - f) * 0.95));
    const [s, z] = lay(neck, NECK, 1.85, 2.6, 1.5, 1, (u) => 24 + (f * 1.12 - 24) * Math.min(1, u * 2.6) - 34 * u ** 5);
    const h = ((f * 0.45 - 34) * Math.PI) / 180, c = Math.cos(h), n = Math.sin(h);
    const q = (x, y) => at(s + x * c - y * n, 0, z + x * n + y * c);
    const pts = [q(-1.5, 2.4), q(3, 4.8), q(6.5, 4), q(9, 1.6), q(13, 0.8), q(13, -2.2), q(5, -3), q(-1, -2.4)];
    skull.setAttribute("d", poly(fillet(pts, pts.map(() => 3), 4)));
    jaw.setAttribute("d", open([q(12.4, -0.8), q(6, -1.2), q(3, -0.2)]));
    const e = q(4.4, 2);
    eye.setAttribute("d", poly(circ(2.1, 18).map((o) => [e[0] + o.u, e[1] + o.v])));
  }

  const B = register(stage, (dt) => { const m = stepS(sw, dt); if (sw.x !== last) { last = sw.x; draw(); } return m; });
  bag.add(B.unregister);
  const root = at(NECK[0], 0, NECK[1]), far = at(NECK[0] + 10, 0, NECK[1])[0] - root[0], up = root[1] - at(NECK[0], 0, NECK[1] + 10)[1];
  function aim(p) {
    if (p) { const a = (Math.atan2((root[1] - p[1]) / up, (p[0] - root[0]) / far) * 180) / Math.PI; sw.t = clamp(a < -90 ? 82 : a, -16, 82); } else sw.t = REST;
    read.textContent = p ? Math.round(sw.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sw.k = 100 * v; sw.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "dinosaurhall",
  means: "A museum hall: the long-necked skeleton sweeps its neck bone by bone to the pointer while its tail swings the other way.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[300, 175], [300, 120], [235, 60], null],
  mount,
});

/**
 * Pirate cove: a galleon at anchor between rocks, and on the beach before it
 * a palm and a big banded chest. The nearer the pointer comes to the chest,
 * the wider its lid swings back over the gold, and the galleon lets its
 * sails fall with it. At rest the lid stands part open, bright, the sails
 * half set. The slider is how wide the lid may open.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, run, seg, spring, stepS,
  tdone, tset, tval, tween, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** The few solids this scene is built from, drawn with one camera. */
function kit(C) {
  const P = proj(C), front = facing(C);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const soft = (pts, r = 1) => poly(fillet(pts, pts.map(() => r)));
  const shape = (p, pts, r, cls = "sil") => line(p, soft(pts, r), cls);
  const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  // a round solid, straight or tapering
  const cone = (p, x, y, r0, r1, z0, z1) => {
    const s = solid(p);
    put(s, { sil: poly(hull(ringAt(P, disc(x, y, r0), z0).concat(ringAt(P, disc(x, y, r1), z1)))), crease: r1 > 1.5 ? open(ringAt(P, run(disc(x, y, r1 - 0.9), front), z1)) : "" });
    return s;
  };
  // a ground plate with a free, convex outline
  const plate = (p, pts, rr, b, z0, z1) => {
    const q = fillet(pts, pts.map(() => rr), 8), n = q.length, s = solid(p);
    const ring = (d) => q.map((c, i) => {
      const a = q[(i + n - 1) % n], e = q[(i + 1) % n], l = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1, nu = (e[1] - a[1]) / l, nv = (a[0] - e[0]) / l;
      return { u: c[0] - nu * d, v: c[1] - nv * d, nu, nv };
    });
    put(s, prism(P, front, ring(0), ring(b), z0, z1));
    return s;
  };
  // a profile [s, z] pushed along x or y; its near face shows as an inset crease
  const on = (ax) => (ax === "x" ? (s, a, z) => P(a, s, z) : (s, a, z) => P(s, a, z));
  const extD = (prof, ax, a0, a1, dz = 0, r = 1) => {
    const q = on(ax), f = (a) => prof.map(([s, z]) => q(s, a, z + dz)), ss = prof.map((v) => v[0]), zz = prof.map((v) => v[1]);
    const cs = (Math.min(...ss) + Math.max(...ss)) / 2, cz = (Math.min(...zz) + Math.max(...zz)) / 2, ks = 1 - 1.1 / (Math.max(...ss) - cs), kz = 1 - 1.1 / (Math.max(...zz) - cz);
    const inn = prof.map(([s, z]) => q(cs + (s - cs) * ks, a1, cz + (z - cz) * kz + dz));
    return { sil: soft(hull(f(a0).concat(f(a1))), r), crease: soft(inn, r) };
  };
  const ext = (p, ...a) => { const s = solid(p); put(s, extD(...a)); return s; };
  // a pane, door or panel on a face: ax is the way the face looks
  const pane = (ax, at, s, z, w, h) => { const q = on(ax); return poly([q(s, at, z), q(s + w, at, z), q(s + w, at, z + h), q(s, at, z + h)]); };
  // a house with a pitched roof; a runs along the ridge, b across it
  const house = (p, ax, a0, b0, a1, b1, z, h, rise, e = 2.5, t = 2) => {
    const q = ax === "x" ? P : (a, b, v) => P(b, a, v), m = (b0 + b1) / 2, zE = z + h, zR = zE + rise, zl = zE - (e * rise) / (m - b0);
    shape(p, hull([q(a0, b1, z), q(a1, b1, z), q(a1, b0, z), q(a1, b0, zE), q(a1, m, zR), q(a0, m, zR), q(a0, b1, zE)]), 0.8);
    const A = a1 + e, B = a0 - e;
    shape(p, [q(A, m, zR + t), q(A, b0 - e, zl + t), q(A, b0 - e, zl), q(A, m, zR), q(A, b1 + e, zl), q(A, b1 + e, zl + t)], 0.5);
    return shape(p, hull([q(B, m, zR + t), q(A, m, zR + t), q(A, b1 + e, zl + t), q(B, b1 + e, zl + t), q(A, b1 + e, zl), q(B, b1 + e, zl)]), 0.8);
  };
  return { P, front, line, soft, shape, disc, box, cone, plate, ext, extD, pane, house, on };
}

const REST = 52, CX0 = 34, CX1 = 78, CY0 = 84, CY1 = 111, CZ = 20, FLIP = 39;
const SAILS = [[42, 46, 27, 19], [42, 75, 22, 14], [72, 50, 29, 21], [72, 81, 23, 15]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wide = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-6, 118, -7], [134, 0, -7], [120, 126, -7], [42, 27, 98], [72, 27, 102]], 200, 166);
  const K = kit(C), { P, line, box, cone, disc, shape, soft, pane } = K, g = mk("g", {}, svg);
  K.plate(g, [[4, -2], [112, -6], [138, 20], [136, 108], [116, 128], [18, 128], [-8, 108], [-8, 18]], 16, 2, -7, 0);
  line(g, [[-2, 34, 14], [14, 56, 18], [60, 58, 22], [112, 46, 14], [20, 8, 14]].map(([x, y, w]) => seg(P(x, y, 0), P(x + w, y, 0))).join(""));

  // the headland behind, a tooth of rock and its smaller neighbour
  const rock = (x, y, w, h) => {
    const p = [P(x - w, y - w * 0.6, 0), P(x - w * 0.3, y, h * 0.8), P(x + w * 0.1, y, h), P(x + w * 0.6, y, h * 0.62), P(x + w, y - w * 0.3, 0), P(x + w * 0.9, y + w * 0.8, 0), P(x - w * 0.7, y + w, 0)];
    shape(g, hull(p), 3);
    line(g, open([P(x + w * 0.1, y, h), P(x + w * 0.2, y + w * 0.4, h * 0.55), P(x + w * 0.05, y + w * 0.7, h * 0.3), P(x + w * 0.25, y + w * 0.85, 1)]));
  };
  rock(118, 8, 13, 42); rock(129, 24, 8, 20);

  // the galleon, its bow to the far side and its stern gallery to us
  line(g, seg(P(28, 27, 20), P(-2, 27, 38)), "nf");
  const ring = (x0, y0, x1, y1, r) => { const q = rings(x0, y0, x1, y1, r, 1.6); return q; };
  const [top, inn] = ring(14, 13, 104, 41, 13), [low] = ring(24, 19, 100, 35, 8);
  put(solid(g), { sil: poly(hull(ringAt(P, low, 0).concat(ringAt(P, top, 18)))), crease: open(ringAt(P, run(inn, K.front), 18)) });
  line(g, [34, 45, 56, 67].map((x) => pane("y", 40, x, 8, 5, 4.5)).join(""));
  box(g, 18, 16, 36, 38, 18, 25, 5);
  const sails = [];
  for (const [mx, h] of [[42, 98], [72, 103]]) {
    cone(g, mx, 27, 1.6, 1, 18, h);
    for (const s of SAILS.filter((q) => q[0] === mx)) {
      const cloth = line(g, "", "sil"), seam = line(g, "");
      line(g, poly(hull([P(mx + 2, 27 - s[3] - 2, s[1] + s[2] - 5), P(mx + 2, 27 + s[3] + 2, s[1] + s[2] - 5), P(mx + 2, 27 + s[3] + 2, s[1] + s[2] - 2.6), P(mx + 2, 27 - s[3] - 2, s[1] + s[2] - 2.6)])), "");
      sails.push({ mx, z1: s[1] + s[2] - 5, h: s[2] - 4, w: s[3], cloth, seam, low: s[1] < 60 });
    }
    shape(g, [P(mx, 27, h), P(mx, 42, h - 3.5), P(mx, 27, h - 8)], 0.6, "");
  }
  box(g, 80, 13, 106, 41, 18, 37, 2.5);
  box(g, 92, 13, 107, 41, 37, 44, 2.5);
  line(g, [17, 24, 31].map((y) => pane("x", 106, y, 25, 5, 8)).join("") + pane("y", 41, 84, 25, 5, 7) + pane("y", 41, 94, 25, 5, 7) + seg(P(106, 15, 21), P(106, 39, 21)));
  line(g, open(Array.from({ length: 9 }, (_, i) => P(30 - i * 1.6, 42 + i * 1.6, 12 - i * 1.5))), "nf");

  // the beach, a rock at its tip, the palm
  K.plate(g, [[-4, 84], [44, 66], [104, 62], [134, 52], [134, 106], [114, 125], [20, 125], [-5, 106]], 12, 1.6, 0, 3);
  rock(4, 84, 7, 13);

  // the chest: body, gold, and a barrel lid on a hinge along its back edge
  const body = box(g, CX0, CY0, CX1, CY1, 3, CZ, 1, 1.4);
  const bands = [CX0 + 7, CX1 - 12];
  line(body.g, bands.map((x) => pane("y", CY1, x, 3, 5, CZ - 3)).join("") + pane("x", CX1, CY0 + 10, 10, 8, 3));
  const gold = mk("g", {}, g), lid = mk("g", {}, g), M = (CY0 + CY1) / 2;
  shape(gold, hull([[CX0 + 2, CY0 + 3, CZ], [CX1 - 2, CY0 + 3, CZ], [CX1 - 2, CY1 - 2, CZ], [CX0 + 2, CY1 - 2, CZ], [CX0 + 14, M, CZ + 7], [CX1 - 14, M, CZ + 7]].map((q) => P(...q))), 4, "");
  for (const [x, y, z] of [[44, 92, 2], [60, 90, 5], [70, 95, 2], [52, 97, 5.5], [63, 101, 3.5], [43, 103, 1], [54, 105, 1.5], [71, 105, 0.5]]) cone(gold, x, y, 4.4, 4.4, CZ + z, CZ + z + 1.6);
  const shell = line(lid, "", "sil"), under = line(lid, "", ""), marks = line(lid, "");
  const latch = box(g, (CX0 + CX1) / 2 - 3, CY1, (CX0 + CX1) / 2 + 3, CY1 + 1.5, CZ - 9, CZ - 1, 0.6, 0.6);
  const LD = CY1 - CY0, prof = [[0, 0], [0, 3], ...Array.from({ length: 13 }, (_, i) => { const q = Math.PI * (1 - i / 12); return [LD / 2 + (LD / 2) * Math.cos(q), 3 + 8 * Math.sin(q)]; }), [LD, 0]];

  // the palm, nearest of all on the right
  const tk = Array.from({ length: 15 }, (_, i) => { const t = i / 14; return P(112 + 3 * t + 9 * t * t, 111 - 9 * t - 3 * t * t, 3 + 46 * t - 3 * t * t); });
  const side = (w, s) => tk.map(([x, y], i) => [x + s * w * (1 - i / 30), y]);
  shape(g, [...side(4.2, -1), ...side(4.2, 1).reverse()], 1);
  line(g, tk.slice(1, -2).map(([x, y], i) => seg([x - 3.4 + i * 0.1, y - 0.6], [x + 3.4 - i * 0.1, y + 1])).join(""));
  const crown = [124, 99, 46.5];
  for (const a of [3.9, 4.8, 3.0, 5.7, 2.2, 0.2, 1.5, 0.8]) {
    const mid = Array.from({ length: 11 }, (_, i) => { const t = i / 10, r = 24 * t; return P(crown[0] + r * Math.cos(a), crown[1] + r * Math.sin(a), crown[2] + 14 * t - 25 * t * t); });
    const off = (s) => mid.map(([x, y], i) => { const b = mid[Math.min(10, i + 1)], c = mid[Math.max(0, i - 1)], l = Math.hypot(b[0] - c[0], b[1] - c[1]) || 1, w = s * 4.8 * Math.sin(Math.PI * Math.min(1, 0.12 + i / 11.4)); return [x - ((b[1] - c[1]) / l) * w, y + ((b[0] - c[0]) / l) * w]; });
    shape(g, [...off(1), ...off(-1).reverse()], 0.8);
    line(g, open(mid.slice(0, 10)));
  }

  let last = NaN, behind = null;
  function draw(deg) {
    if (deg === last) return;
    last = deg;
    const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180);
    const at = (x, [dy, dz]) => P(x, CY0 + dy * c - dz * s, CZ + dy * s + dz * c), end = (x) => prof.map((q) => at(x, q));
    shell.setAttribute("d", soft(hull(end(CX0).concat(end(CX1))), 0.8));
    const open2 = deg > FLIP;
    if (open2 !== behind) { behind = open2; if (open2) gold.before(lid); else latch.g.before(lid); }
    under.setAttribute("d", open2 ? poly([at(CX0 + 2, [1, 0]), at(CX1 - 2, [1, 0]), at(CX1 - 2, [LD - 2, 0]), at(CX0 + 2, [LD - 2, 0])]) : "");
    marks.setAttribute("d", open2 ? bands.map((x) => seg(at(x + 2.5, [2, 0]), at(x + 2.5, [LD - 3, 0]))).join("") : bands.flatMap((x) => [x, x + 5]).map((x) => open(prof.slice(4).map((q) => at(x, q)))).join(""));
    // the sails fall as the lid lifts
    const f = clamp(0.16 + (deg / 112) * 0.84, 0, 1);
    for (const q of sails) {
      const z0 = q.z1 - q.h * f, b = 3 + 4 * f, w = q.w, N = 8;
      const pt = (v, t) => P(q.mx + 2 + b * Math.sin(t * 2.5), 27 + v * (1 + 0.05 * t), lerp(q.z1, z0 + 3 * f * (1 - (v / w) ** 2), t));
      const down = (v, t0 = 0) => Array.from({ length: N + 1 }, (_, i) => pt(v, lerp(t0, 1, i / N)));
      q.cloth.setAttribute("d", poly([...down(w), ...[0.6, 0.2, -0.2, -0.6].map((k) => pt(k * w, 1)), ...down(-w).reverse()]));
      q.seam.setAttribute("d", [-0.36, 0.36].map((k) => open(down(k * w, 0.06))).join(""));
    }
  }
  const sp = spring(REST, { eps: 0.05 });
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: how near the pointer is to the chest's fixed middle
  const mid = P((CX0 + CX1) / 2, M, CZ);
  function aim(t) {
    sp.t = t === null ? REST : clamp(t * wide, 0, wide);
    shell.classList.add("hi");
    read.textContent = t === null ? "rest" : Math.round(sp.t) + "°";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, {
    move: ([x, y]) => (Math.abs(x - 200) > 185 || y < 8 || y > 312 ? aim(null) : aim(1.2 - Math.hypot(x - mid[0], y - mid[1]) / 130)),
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { wide = v; }, destroy: bag.dispose };
}

hairline({
  name: "pirateshipcove",
  means: "A pirate cove: the nearer the pointer comes, the wider the treasure chest opens, and the galleon at anchor drops its sails.",
  rules: [1, 3, 5, 8],
  range: [70, 112, 118],
  tour: [[143, 193], [235, 110], [180, 180], null],
  mount,
});

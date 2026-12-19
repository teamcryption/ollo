/**
 * Hostel dorm: a two-wall room with a row of five tall lockers, two bunk beds
 * standing out from the other wall, each with its ladder, a window between
 * them and a rucksack on the floor. The pointer opens the lockers: the nearest
 * door swings widest and the others less with distance, so what is inside each
 * shows. At rest one door stands ajar, bright. The slider is how far they open.
 *
 * The pattern: a falloff along a row, a spring per door; a locker is picked by
 * the screen x of its resting front, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
/** A footprint turned by a about its own origin, then set down at (x, y). */
const turn = (ring, a, x, y) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: x + q.u * c - q.v * s, v: y + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

/** The camera and the few builders: boxes, rounds, loaves, marks on a wall or a top. */
function kit(svg, S, ext, cy = 164) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, Math.min(0.9, Math.min(x1 - x0, y1 - y0) * 0.3));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r, r > 12 ? 72 : 28), b ? disc(x, y, r - b, r > 12 ? 72 : 28) : null, z0, z1));
    return s;
  };
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 24).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const pill = (a, b, r) => poly(hull(ball(a, r).concat(ball(b, r))));
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  return { C, P, front, g, line, box, cyl, pill, fy, fx };
}
/** The slab and the two back walls as one L, T thick. */
function shell({ P, g, box }, W, D, H, T = 4) {
  box(g, -T, -T, W, D, -4, 0, 3);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
}
const extent = (W, D, H, T = 4) => [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]];

const W = 120, D = 104, H = 82, N = 5, Y0 = 15, LW = 17, FX = 15, LH = 64, TH = 1.6;
const REST = [0.1, 0.16, 0.08, 0.5, 0.05], FAV = 3, MAX = 1.85;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const K = kit(svg, 1.66, extent(W, D, H)), { P, front, g, line, box, cyl, pill, fy, fx } = K;
  let reach = value;
  shell(K, W, D, H);
  // the window between the bunks, with its blind half down
  line(g, fy(0, 65, 34, 86, 70), "");
  line(g, fy(0, 67, 36, 84, 68));
  line(g, seg(P(75.5, 0, 36), P(75.5, 0, 68)) + seg(P(67, 0, 52), P(84, 0, 52)));

  // the lockers: one carcass, four openings, a shelf and a hanging towel in each
  box(g, 0, Y0 - 1, FX, Y0 + N * LW + 1, 0, LH + 3, 1);
  const doors = REST.map((a, k) => {
    const y = Y0 + k * LW;
    line(g, fx(FX, y + 0.6, 3, y + LW - 0.6, LH), "");
    line(g, open([P(FX, y + 5, LH), P(FX, y + 5, 6), P(FX, y + LW - 0.6, 6)]) + seg(P(FX, y + 0.6, 47), P(FX, y + LW - 0.6, 47)));
    line(g, fx(FX, y + 6, 16 + (k % 2) * 6, y + LW - 4, 42, 2), "");
    return { y, sx: P(FX, y + LW / 2, 0)[0], a: spring(a), last: NaN };
  });
  for (const d of doors) { d.s = solid(g); d.m = line(g, ""); }
  const LEAF = rings(-TH, 0.4, 0, LW - 0.4, 0.5, 0.4);

  // a bunk: headboard on the wall, two beds, then posts, rails and ladder at the foot
  const bunk = (x, y0, x1, y1) => {
    box(g, x, y0, x1, y0 + 2.4, 0, 62, 1);
    for (const z of [11, 41]) {
      box(g, x, y0 + 2.4, x1, y1 - 2, z, z + 4, 1);
      box(g, x + 1, y0 + 2.4, x1 - 1, y1 - 2.4, z + 4, z + 9, 2.4);
      box(g, x + 4, y0 + 4, x1 - 4, y0 + 13, z + 9, z + 12, 2.6);
      box(g, x + 0.4, y0 + 22, x1 - 0.4, y1 - 2.2, z + 4, z + 10.4, 2.4);
    }
    box(g, x, y1 - 2, x + 2.4, y1 + 0.4, 0, 62, 0.8);
    box(g, x, y1 - 2, x1, y1 + 0.2, 57, 59.4, 0.8);
    box(g, x1 - 2.4, y1 - 2, x1, y1 + 0.4, 0, 62, 0.8);
    for (let z = 9; z < 56; z += 9) box(g, x + 6, y1 + 0.6, x + 16, y1 + 1.8, z, z + 1.6, 0.5);
    for (const u of [5, 15]) box(g, x + u, y1 + 0.6, x + u + 1.8, y1 + 2.4, 0, 58, 0.6);
  };
  bunk(37, 2, 63, 58);
  bunk(89, 2, 115, 58);
  // the rucksack: body, lid and pocket
  box(g, 62, 74, 76, 84, 0, 20, 4);
  box(g, 61.4, 73.4, 76.6, 85, 19, 24, 4);
  box(g, 64, 84, 74, 88, 2, 12, 2);

  function draw(d) {
    if (d.a.x === d.last) return;
    const a = (d.last = d.a.x), x = FX + TH;
    put(d.s, prism(P, front, turn(LEAF[0], -a, x, d.y), turn(LEAF[1], -a, x, d.y), 3, LH));
    // vents and a catch on whichever face of the leaf is toward us
    const o = Math.cos(a) > Math.sin(a) ? 0 : -TH, at = (t, z) => P(x + o * Math.cos(a) + t * Math.sin(a), d.y - o * Math.sin(a) + t * Math.cos(a), z);
    let m = seg(at(LW - 3.4, 28), at(LW - 3.4, 34));
    if (o === 0) for (const z of [50, 53.5, 57]) m += seg(at(5, z), at(LW - 5, z));
    else m += open([at(3.5, 42), at(LW - 4, 42), at(LW - 4, 57), at(3.5, 57), at(3.5, 42)]);
    d.m.setAttribute("d", m);
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const d of doors) { if (stepS(d.a, dt)) m = true; draw(d); }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let act = FAV;
    if (p) doors.forEach((d, k) => { if (Math.abs(p[0] - d.sx) < Math.abs(p[0] - doors[act].sx)) act = k; });
    doors.forEach((d, k) => {
      d.a.t = p ? MAX * reach * Math.max(0.3, 1 - Math.abs(k - act) * 0.1) : REST[k];
      d.s.sil.classList.toggle("hi", k === act);
    });
    read.textContent = p ? Math.round((doors[act].a.t * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "hosteldorm",
  means: "A hostel dorm with two bunk beds: the locker doors swing open toward the pointer, the nearest one widest.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.92, 1],
  tour: [[150, 170], [110, 180], [80, 190], null],
  mount,
});

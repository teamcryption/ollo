/**
 * Dry cleaners: a garment conveyor loops over the shop, shirts, dresses and
 * coats hanging from it, with a drum machine on one wall, a steam press and a
 * counter with folded shirts in front. The garments travel round the rail as
 * the pointer crosses the shop, and the one nearest the pointer at the front
 * is bright. At rest they hang unevenly, a dress in front. The slider is how
 * far a full crossing sends them.
 *
 * The pattern: one spring for the whole loop, from the pointer's x on screen;
 * the bright one is chosen from where the loop is going, not where it is.
 */
const {
  Cam, circ, clamp, disposer, facing, fillet, fit, hull, mk, open, pointer, poly, prism, proj,
  put, register, ringAt, rings, rrect, run, seg, solid, spring, stepS,
} = HL;

/** The base slab, with two back walls when H is given, and the few builders; every one is rounded and opaque. */
function kit(svg, S, W, D, H, top, cy, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], ...(H ? [[-T, -T, H], [-T, D, H], [W, -T, H]] : []), ...top], 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const wire = (p, pts, cls) => line(p, open(pts.map((q) => P(...q))), cls);
  const at = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, (x1 - x0) * 0.3, (y1 - y0) * 0.3));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.7) => {
    const s = solid(p);
    put(s, prism(P, front, at(x, y, r), r > b * 2 ? at(x, y, r - b) : null, z0, z1));
    return s;
  };
  // a solid whose top is smaller than its foot: [x0, y0, x1, y1] for each
  const taper = (p, f, t, z0, z1, r = 1.5, b = 0.9) => {
    const s = solid(p), a = rrect(...f, r, 4), c = rrect(...t, r, 4), i = rrect(t[0] + b, t[1] + b, t[2] - b, t[3] - b, r, 4);
    put(s, { sil: poly(hull(ringAt(P, a, z0).concat(ringAt(P, c, z1)))), crease: open(ringAt(P, run(i, front), z1)) });
    return s;
  };
  // a solid of revolution: the hull of its rings [r, z]
  const turn = (p, x, y, prof, cls = "sil") => line(p, poly(hull(prof.flatMap(([r, z]) => ringAt(P, at(x, y, r), z)))), cls);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const fz = (z, x0, y0, x1, y1, r = 0.8) => poly(rrect(x0, y0, x1, y1, r, 4).map((q) => P(q.u, q.v, z)));
  box(g, -T, -T, W, D, -4, 0, 4, 1.4);
  if (H) {
    const b = 0.9, i = T - b;
    put(solid(g), {
      sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
      crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
    });
  }
  return { C, P, front, g, line, wire, at, box, cyl, taper, turn, fx, fy, fz };
}

const N = 13, RX = 64, RY = 30, HL2 = 28, R = 17, ZR = 68, LEN = 4 * HL2 + 2 * Math.PI * R;

/** Where the loop is at s along it: [x, y, turn of the hanger]. */
function along(s) {
  s = ((s % LEN) + LEN) % LEN;
  const A = 2 * HL2, B = Math.PI * R;
  if (s < A) return [RX - HL2 + s, RY + R, 0];
  if (s < A + B) { const t = (s - A) / R; return [RX + HL2 + R * Math.sin(t), RY + R * Math.cos(t), -t]; }
  if (s < 2 * A + B) return [RX + HL2 - (s - A - B), RY - R, -Math.PI];
  const t = (s - 2 * A - B) / R;
  return [RX - HL2 - R * Math.sin(t), RY - R * Math.cos(t), Math.PI - t];
}
/** Half outlines, hanger down: [across, down]; mirrored for the other side. */
const CUTS = [
  { d: 25, o: [[1.6, 3], [5.6, 5.4], [8.4, 14], [5.8, 15.4], [4.6, 11], [4.8, 25]], m: [[[0, 5], [0, 24]], [[-1.6, 3], [0, 6], [1.6, 3]]] },
  { d: 40, o: [[2.4, 3.4], [4.8, 5], [3.6, 16], [8.6, 40]], m: [[[-3.6, 16], [3.6, 16]], [[-1.4, 19], [-3.6, 38]], [[1.4, 19], [3.6, 38]]] },
  { d: 37, o: [[1.8, 3], [6, 5.6], [8.6, 22], [6, 23], [5.2, 14], [6.6, 37]], m: [[[-1.8, 3], [0.4, 14], [0.4, 36]], [[1.8, 3], [0.4, 14]], [[2.4, 24], [4.6, 24]]] },
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, line, at, box, cyl, taper, fx, fy, fz } = kit(svg, 1.72, 112, 106, 82, [], 164);
  let reach = value, last = null;

  // the rail's drops to the far wall, and the machine with its round door
  line(g, fy(0, 22, 8, 100, 78, 1.4));
  const far = mk("g", {}, g), near = mk("g", {}, g);
  box(g, 1, 60, 19, 98, 0, 52, 2);
  const door = (r) => poly(circ(r, 48).map((q) => P(19, 79 + q.u, 25 + q.v)));
  line(g, door(14), ""); line(g, door(10.6) + fx(19, 64, 43, 80, 48.6, 0.8) + fx(19, 84, 43, 94, 48.6, 0.8) + seg(P(19, 91, 22), P(19, 91, 28)));

  // the steam press: a padded board, its lid up on an arm, a pedal
  box(g, 84, 70, 106, 84, 0, 14, 1.4);
  box(g, 80, 66, 110, 88, 14, 18, 6, 1.2);
  box(g, 92, 62, 98, 66, 8, 34, 1.2);
  line(g, poly(hull([[81, 66, 24], [109, 66, 24], [81, 71, 42], [109, 71, 42], [81, 63, 25.6], [109, 63, 25.6], [81, 68, 43.6], [109, 68, 43.6]].flatMap(([x, y, z]) => circ(1.6, 12).map((q) => { const c = P(x, y, z); return [c[0] + q.u, c[1] + q.v]; })))), "sil");

  // the counter: folded shirts, a bell
  box(g, 30, 80, 72, 94, 0, 22, 1.4); box(g, 27, 77, 75, 97, 22, 25, 2, 1);
  for (const z of [25, 28.4, 31.8]) box(g, 32, 81, 46, 93, z, z + 3.4, 1.4);
  line(g, open([P(37, 93, 35.2), P(39, 88.6, 35.2), P(41, 93, 35.2)]) + seg(P(39, 88.6, 35.2), P(39, 82, 35.2)));
  cyl(g, 64, 88, 3.4, 25, 26); line(g, poly(hull(circ(2.8, 24).flatMap((q) => [P(64 + q.u, 88 + q.v, 26), P(64 + q.u * 0.5, 88 + q.v * 0.5, 28.6)]))), "");

  // the rail: two strands, the far one behind every garment, the near one before the far ones
  const strand = (p, ys) => {
    const r = [], s0 = ys ? -Math.PI * R / 2 : 2 * HL2 + Math.PI * R / 2, L = 2 * HL2 + Math.PI * R;
    for (let i = 0; i <= 48; i++) r.push(along(s0 + (i / 48) * L));
    const d = (o, z) => r.map(([x, y, t]) => P(x + o * Math.sin(-t), y + o * Math.cos(t), z));
    line(p, poly([...d(1.4, ZR), ...d(-1.4, ZR).reverse()]), "");
    line(p, open(d(1.4, ZR - 2.4)), "nf");
  };
  strand(far, false);
  const back = mk("g", {}, far); strand(near, true);
  for (const [x, p] of [[RX - 20, far], [RX + 20, far]]) line(p, seg(P(x, RY - R, ZR), P(x, 0, ZR + 8)), "nf");
  const all = Array.from({ length: N }, (_, i) => {
    const e = mk("g", {}, near), c = CUTS[[1, 0, 2, 0, 1, 2, 0, 1, 0, 2, 1, 0, 2][i]];
    return { i, c, e, sil: line(e, "", "sil"), cr: line(e, ""), hook: line(e, "", "nf"), off: (i + [0, 0.12, -0.1, 0.08][i % 4]) * LEN / N, far: null, depth: 0 };
  });

  function draw(s) {
    for (const q of all) {
      const [x, y, t] = along(q.off + s), a = t + 0.5, c = Math.cos(a), n = Math.sin(a);
      const f = ([u, d]) => P(x + u * c, y - u * n, ZR - 3 - d);
      const o = q.c.o, pts = [...o, ...o.map(([u, d]) => [-u, d]).reverse()];
      q.sil.setAttribute("d", poly(fillet(pts.map(f), pts.map(() => 1.4), 3)));
      q.cr.setAttribute("d", q.c.m.map((m) => open(m.map(f))).join(""));
      q.hook.setAttribute("d", open([P(x, y, ZR - 1), f([0, 0.6]), f([2.2, 3.2])]) + seg(f([0, 0.6]), f([-2.2, 3.2])));
      q.far = y < RY; q.depth = x + y;
    }
    for (const q of [...all].sort((p, r) => p.depth - r.depth)) (q.far ? back : near).append(q.e);
  }
  const REST = 6, sp = spring(REST);
  let was = NaN;
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    if (sp.x !== was) draw((was = sp.x));
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    last = p;
    const u = p ? clamp((p[0] - 90) / 220, 0, 1) : 0;
    sp.t = p ? REST + 10 + u * LEN * 0.6 * reach : REST;
    // the bright one: nearest the pointer along the front strand, once the loop has arrived
    const X = p ? clamp(p[0], P(RX - HL2, RY + R, 50)[0], P(RX + HL2, RY + R, 50)[0]) : P(RX + 4, RY + R, 50)[0];
    let act = 0, bd = Infinity;
    for (const q of all) { const [x, y] = along(q.off + sp.t), d = y < RY + R - 2 ? Infinity : Math.abs(P(x, y, 50)[0] - X); if (d < bd) { bd = d; act = q.i; } }
    for (const q of all) q.sil.classList.toggle("hi", q.i === act);
    read.textContent = p ? Math.round((sp.t - REST) / LEN * N) + " items" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(last); }, destroy: bag.dispose };
}

hairline({
  name: "drycleaners",
  means: "A dry cleaner's cut open: shirts, dresses and coats travel round the overhead rail as the pointer crosses the shop.",
  rules: [1, 5, 6, 8],
  range: [0.5, 1, 1.6],
  tour: [[160, 150], [210, 170], [270, 180], null],
  mount,
});

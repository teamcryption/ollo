/**
 * Spa floor plan: a spa with its ceiling off. Two treatment rooms, each with
 * a massage couch, and a round lounge bench about a fire bowl stand along the
 * back; three plunge pools of different widths lie in front under slatted
 * covers. The cover of the pool under the pointer rolls back to where the
 * pointer is, winding up on its roller, and the others roll less the farther
 * they are. At rest one pool lies half open, bright. The slider is the reach.
 *
 * The pattern: a continuous pull with a falloff (springs).
 */
const {
  Cam, clamp, circ, facing, fit, hull, lerp, open, poly, prism, proj, ringAt, rrect, seg, spring, stepS,
  unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** A ring turned by a radians and moved to (x, y). */
const turn = (ring, x, y, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: x + q.u * c - q.v * s, v: y + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

/** The camera and its few builders: a turned box, a round, marks on a top. */
function kit(svg, S, pts, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, pts, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const setBar = (s, x, y, a, u0, v0, u1, v1, z0, z1, r = 1, b = 0.7) => put(s, prism(P, front,
    turn(rrect(u0, v0, u1, v1, r, 4), x, y, a), turn(rrect(u0 + b, v0 + b, u1 - b, v1 - b, Math.max(r - b, 0.2), 4), x, y, a), z0, z1));
  const bar = (p, ...q) => { const s = solid(p); setBar(s, ...q); return s; };
  const box = (p, x0, y0, x1, y1, z0, z1, r, b) => bar(p, 0, 0, 0, x0, y0, x1, y1, z0, z1, r, b);
  const disc = (x, y, r, n = 40) => turn(circ(r, n), x, y, 0);
  const cyl = (p, x, y, r, z0, z1, b = 0.9) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); return s; };
  const top = (z, ring) => poly(ringAt(P, ring, z));
  return { C, P, front, g, line, setBar, bar, box, disc, cyl, top };
}
const W = 148, D = 108, H = 14, Y0 = 60, Y1 = 102, POOLS = [[5, 49], [58, 92], [101, 143]], REST = [0.72, 0, 0.14], FAV = 0, N = 9;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const { C, P, g, line, setBar, box, disc, cyl, top } = kit(svg, 1.72, [[-4, D, -4], [W, -4, -4], [W, D, -4], [-4, -4, H], [-4, D, H], [W, -4, H]], 168);
  box(g, -4, -4, W, D, -5, 0, 4, 1.4);
  box(g, -4, -4, W, -1, 0, H, 0.8, 0.6);
  box(g, -4, -1, -1, 52, 0, H, 0.8, 0.6);

  // a treatment room: a couch with its head rest and a round stool
  for (const x of [0, 46]) {
    box(g, x + 10, 8, x + 27, 41, 0, 8, 3, 1.1);
    box(g, x + 13, 10, x + 24, 17, 8, 10.4, 3, 0.9);
    line(g, seg(P(x + 10.8, 26, 8), P(x + 26.2, 26, 8)) + seg(P(x + 10.8, 37, 8), P(x + 26.2, 37, 8)));
    cyl(g, x + 35, 30, 4, 0, 6);
    box(g, x + 42, -1, x + 45, 50, 0, H, 0.8, 0.6);
  }
  box(g, -1, 49, 10, 52, 0, H, 0.8, 0.6);
  box(g, 27, 49, 56, 52, 0, H, 0.8, 0.6);
  box(g, 73, 49, 91, 52, 0, H, 0.8, 0.6);

  // the lounge: a round bench, its well, and the fire bowl in the middle
  const lx = 119, ly = 25;
  cyl(g, lx, ly, 21, 0, 6, 1);
  line(g, top(6, disc(lx, ly, 13)), "");
  line(g, open(ringAt(P, disc(lx, ly, 13).filter((q) => q.u + q.v < lx + ly - 2).sort((a, b) => (a.u - a.v) - (b.u - b.v)), 0.8)));
  cyl(g, lx, ly, 5, 2, 8);

  const pools = POOLS.map(([x0, x1], i) => {
    const s = mk("g", {}, g), m = (x0 + x1) / 2, r = 5;
    line(s, top(0, rrect(x0 - 2, Y0 - 2, x1 + 2, Y1 + 2, r + 2, 6)), "sil");
    line(s, top(0, rrect(x0, Y0, x1, Y1, r, 6)), "");
    // the water, a little below the rim, with the steps in at one corner and three ripples
    line(s, open([P(x0 + 4, Y1 - 5, 0), P(x0 + 4, Y0 + 5, 0), P(x1 - 4, Y0 + 5, 0)]));
    const wave = (y, a, b) => open(Array.from({ length: 17 }, (_, k) => P(lerp(a, b, k / 16), y + 1.3 * Math.sin((k / 16) * Math.PI * 4), 0)));
    line(s, wave(Y0 + 14, m - 8, x1 - 6) + wave(Y0 + 23, x0 + 8, m + 6) + wave(Y0 + 32, m - 6, x1 - 8));
    const cover = solid(s), slats = line(s, ""), roll = mk("path", { class: "sil" }, s), end = line(s, "");
    return { x0, x1, m, i, cover, slats, roll, end, sp: spring(REST[i]), last: NaN };
  });

  function draw(p) {
    const t = p.sp.x;
    if (t === p.last) return;
    p.last = t;
    const a = p.x0 - 1, b = p.x1 + 1, y = lerp(Y1 + 1, Y0 + 5, t), R = 2.6 + 2.8 * t;
    setBar(p.cover, 0, 0, 0, a, Y0 - 1, b, y, 0, 1.8, 1, 0.7);
    let d = "";
    for (let k = 1; k <= N; k++) { const q = y - (k * (Y1 - Y0 + 2)) / (N + 1); if (q > Y0 + R + 1) d += seg(P(a + 0.8, q, 1.8), P(b - 0.8, q, 1.8)); }
    p.slats.setAttribute("d", d);
    // the roller the cover winds on to
    const ring = (x, r) => circ(r, 24).map((q) => P(x, Y0 + 1 + q.u, R + 1 + q.v));
    p.roll.setAttribute("d", poly(hull(ring(a - 1, R).concat(ring(b + 1, R)))));
    p.end.setAttribute("d", poly(ring(b + 1, R * 0.45)));
  }
  const B = register(stage, (dt) => { let mv = false; for (const p of pools) { if (stepS(p.sp, dt)) mv = true; draw(p); } return mv; });
  bag.add(B.unregister);

  function aim(pt) {
    const q = pt && unproj(C, pt[0], pt[1], 0), on = q && q[0] > -14 && q[0] < W + 14 && q[1] > -14 && q[1] < D + 14;
    let n = FAV;
    if (on) pools.forEach((p) => { if (Math.abs(p.m - q[0]) < Math.abs(pools[n].m - q[0])) n = p.i; });
    const t = on ? clamp((Y1 + 2 - q[1]) / (Y1 - Y0 - 8), 0, 1) : 0;
    pools.forEach((p) => {
      p.sp.t = on ? t * Math.pow(reach, Math.abs(p.i - n)) : REST[p.i];
      p.roll.classList.toggle("hi", p.i === n); p.cover.sil.classList.toggle("hi", p.i === n);
    });
    read.textContent = on ? Math.round(t * 100) + "%" : "rest";
    B.wake();
  }
  pools.forEach(draw);
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "spaplan",
  means: "A spa with its ceiling off: the cover of the plunge pool under the pointer rolls back, and its neighbours follow.",
  rules: [1, 3, 5, 6],
  range: [0.3, 0.6, 0.85],
  tour: [[120, 170], [187, 186], [271, 223], null],
  mount,
});

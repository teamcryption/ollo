/**
 * Trading floor: a raised ring of desks with a screen at every place,
 * stools outside and the opening bell on its post in the middle, below two
 * great boards that meet in the far corner with a chart running across both. The
 * pointer is where the market runs: the bar under it climbs to the top and
 * the rest fall away from it along both faces. At rest the bars make an uneven
 * climb, one bright. The slider is how high the peak goes.
 *
 * The pattern: a falloff along one row (terrain) that turns the boards'
 * corner, a spring per bar; a bar is picked by its resting screen x.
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

const E = 70, O = 8, RO = 43, RI = 27, DZ = 13, A = -64, Z0 = 30, Z1 = 96, N = 5, PAD = 8, GAP = 5;
const REST = [0.22, 0.4, 0.3, 0.56, 0.42, 0.6, 0.5, 0.86, 0.68, 0.46], FAV = 7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, front, g, line, box, cyl, fy, fx } = kit(svg, 1.43, [[-E, E, -5], [E, -E, -5], [E, E, -5], [-E, -E, Z1]], 165);
  let reach = value;
  box(g, -E, -E, E, E, -5, 0, 5);
  // the two boards on their legs, each a thick panel with its grid
  for (const u of [-E + 3, 0, E - 9]) { box(g, -E + 1, u, A - 1, u + 5, 0, Z0 + 2, 1); if (u > -E + 3) box(g, u, -E + 1, u + 5, A - 1, 0, Z0 + 2, 1); }
  box(g, -E, A, A, E, Z0, Z1, 1.4);
  box(g, -E, -E, E, A, Z0, Z1, 1.4);
  const lo = Z0 + 6, hi = Z1 - 6, L = E - A, bw = (L - 2 * PAD - (N - 1) * GAP) / N;
  line(g, fx(A, A + 3, Z0 + 3, E - 3, Z1 - 3, 1.6) + fy(A, A + 3, Z0 + 3, E - 3, Z1 - 3, 1.6), "nf");
  for (const t of [0, 0.25, 0.5, 0.75]) { const z = lo + (hi - lo) * t; line(g, seg(P(A, A + 5, z), P(A, E - 5, z)) + seg(P(A + 5, A, z), P(E - 5, A, z))); }
  const bars = REST.map((h, i) => {
    const left = i < N, u = left ? E - PAD - i * (bw + GAP) - bw : A + PAD + (i - N) * (bw + GAP);
    return { u, left, el: line(g, "", "sil"), sx: (left ? P(A, u + bw / 2, 0) : P(u + bw / 2, A, 0))[0], h: spring(h), last: NaN };
  });

  const stool = (a) => { const x = O + 53 * Math.cos(a), y = O + 53 * Math.sin(a); cyl(g, x, y, 1.2, 0, 7, 0); cyl(g, x, y, 4.8, 7, 9.4); };
  const places = Array.from({ length: 10 }, (_, i) => ((i + 0.25) / 10) * Math.PI * 2);
  const far = (a) => Math.cos(a) + Math.sin(a) < 0;
  const byDepth = (list) => [...list].sort((p, q) => Math.cos(p) + Math.sin(p) - Math.cos(q) - Math.sin(q));
  // a screen on the ring, its face turned out to the stool
  const SCR = rings(-1.2, -7.5, 1.2, 7.5, 0.8, 0.5);
  const screen = (a) => {
    const x = O + 34 * Math.cos(a), y = O + 34 * Math.sin(a), q = (t, z) => P(x + 1.2 * Math.cos(a) - t * Math.sin(a), y + 1.2 * Math.sin(a) + t * Math.cos(a), z);
    cyl(g, x, y, 1.2, DZ, DZ + 4, 0);
    put(solid(g), prism(P, front, turn(SCR[0], a, x, y), turn(SCR[1], a, x, y), DZ + 3, DZ + 14));
    if (!far(a)) line(g, open([q(-5.4, DZ + 6), q(-2.4, DZ + 9), q(0.6, DZ + 7), q(5.4, DZ + 11.6)]));
  };
  byDepth(places.filter(far)).forEach(stool);
  // the ring desk: its outer drum, the well inside it, and the well's floor line
  cyl(g, O, O, RO, 0, DZ, 1.4);
  line(g, poly(ringAt(P, disc(O, O, RI, 72), DZ)), "");
  const well = circ(RI, 144).filter((q) => { const s = (DZ * 0.8660254) / 0.35355339; const u = q.u - s / 2, v = q.v - s / 2; return Math.hypot(u, v) < RI; });
  const cut = well.findIndex((q, i) => i && Math.hypot(q.u - well[i - 1].u, q.v - well[i - 1].v) > 6);
  line(g, open(ringAt(P, (cut > 0 ? well.slice(cut).concat(well.slice(0, cut)) : well).map((q) => ({ u: q.u + O, v: q.v + O })), 0)));
  let seams = "";
  for (let i = 0; i < 10; i++) { const a = ((i - 0.25) / 10) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); seams += seg(P(O + RI * c, O + RI * s, DZ), P(O + RO * c, O + RO * s, DZ)) + (far(a) ? "" : seg(P(O + RO * c, O + RO * s, DZ - 1), P(O + RO * c, O + RO * s, 1))); }
  line(g, seams);
  byDepth(places.filter(far)).forEach(screen);
  // the bell on its post, then the near half of the ring before it
  cyl(g, O, O, 9, 0, 4, 1.2);
  cyl(g, O, O, 2.4, 4, 22, 0);
  line(g, poly(hull([...ringAt(P, disc(O, O, 8.5), 20), ...ringAt(P, disc(O, O, 7.4), 23), ...ringAt(P, disc(O, O, 5.4), 30), ...ringAt(P, disc(O, O, 2), 33.6)])), "sil");
  line(g, open(ringAt(P, disc(O, O, 7.2), 23.6).slice(0, 15)));
  cyl(g, O, O, 1.6, 33.4, 36, 0);
  byDepth(places.filter((a) => !far(a))).forEach(screen);
  byDepth(places.filter((a) => !far(a))).forEach(stool);

  const B = register(stage, (dt) => {
    let m = false;
    for (const b of bars) {
      if (stepS(b.h, dt)) m = true;
      if (b.h.x === b.last) continue;
      const z = lo + (hi - lo) * clamp((b.last = b.h.x), 0.05, 1);
      b.el.setAttribute("d", b.left ? fx(A, b.u, lo, b.u + bw, z, 1) : fy(A, b.u, lo, b.u + bw, z, 1));
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let act = FAV;
    if (p) bars.forEach((b, i) => { if (Math.abs(p[0] - b.sx) < Math.abs(p[0] - bars[act].sx)) act = i; });
    bars.forEach((b, i) => {
      b.h.t = p ? reach * Math.max(0.08, 1 - 0.22 * Math.abs(i - act)) : REST[i];
      b.el.classList.toggle("hi", i === act);
    });
    read.textContent = p ? "+" + Math.round(clamp(bars[act].h.t - REST[act], 0.01, 1) * 100) + "%" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "tradingfloor",
  means: "A trading floor: a ring of desks under two big boards whose bars climb toward the pointer and fall away from it.",
  rules: [1, 3, 5, 8],
  range: [0.45, 0.95, 1],
  tour: [[125, 132], [215, 110], [290, 130], null],
  mount,
});

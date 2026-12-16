/**
 * Post office: a two-wall post office with a rack of parcels, a bank of letter
 * slots, a pillar box, and a counter with a scale. The pointer draws the
 * nearest parcel out of its bay, its neighbours following less. At rest they
 * stand out unevenly, one bright. The slider is how far they slide.
 *
 * The pattern: a falloff over a grid on a wall, one spring per parcel; parcels
 * are picked by their resting centres on screen.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rings,
  ringAt, rrect, seg, spring, stepS, disposer, mk, pointer, put, register, solid,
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
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  // openings through the two walls, their far edges d behind the face
  const holeX = (p, x, y0, z0, y1, z1, d) => {
    line(p, fx(x, y0, z0, y1, z1), "");
    line(p, open([P(x, y0 + d, z1), P(x, y0 + d, z0 + 0.816 * d), P(x, y1, z0 + 0.816 * d)]));
  };
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { P, front, g, line, box, cyl, fx, fy, holeX };
}
const FX = 16, COLS = 4, ROWS = 3, FAV = 7;
// each parcel: width, height, how far it stands out at rest, its weight
const PARCELS = [
  [15, 13, 3, 4], [13, 10, 5, 2], [16, 14, 2, 6], [14, 12, 5, 3],
  [13, 11, 3, 2], [16, 15, 2, 7], [13, 9, 4, 1], [16, 14, 13, 5],
  [16, 12, 2, 3], [12, 14, 3, 4], [16, 10, 6, 2], [14, 14, 3, 8],
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, front, g, line, box, cyl, fx, fy, holeX } = kit(svg, 1.82, 108, 98, 80);
  let reach = value;

  // the letter slots: a panel of brass flaps, some with post in them
  box(g, 24, 0, 70, 3, 28, 70, 1.4);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
    const x = 27 + c * 21, z = 31 + r * 13;
    line(g, fy(3, x, z, x + 19, z + 10, 1), "");
    if ((r + c) % 2) line(g, poly([P(x + 4, 3, z + 5), P(x + 4, 9, z + 8), P(x + 13, 9, z + 8), P(x + 13, 3, z + 5)]), "");
    line(g, fy(3, x + 2.5, z + 3, x + 16.5, z + 5.4, 1), "");
  }
  // the pillar box
  cyl(g, 90, 15, 13, 0, 4, 0.8);
  cyl(g, 90, 15, 11.5, 4, 42, 0);
  const bend = (r, a0, a1, z) => Array.from({ length: 15 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / 14) * Math.PI) / 180; return P(90 + r * Math.cos(a), 15 + r * Math.sin(a), z); });
  line(g, poly([...bend(11.5, 8, 82, 36.5), ...bend(11.5, 82, 8, 33)]), "");
  line(g, poly([...bend(11.5, 15, 75, 27), ...bend(11.5, 75, 15, 9)]));
  cyl(g, 90, 15, 13.4, 42, 46, 0);
  line(g, poly(hull(ringAt(P, disc(90, 15, 13.4), 46).concat(ringAt(P, disc(90, 15, 10), 49), ringAt(P, disc(90, 15, 4), 51)))), "sil");

  // the rack and its bays
  box(g, 0, 8, FX, 94, 0, 72, 1.4);
  const parcels = PARCELS.map(([w, h, out, kg], i) => {
    const c = i % COLS, r = Math.floor(i / COLS), y = 10.5 + c * 20.8, z = 5 + r * 22;
    holeX(g, FX, y, z, y + 18.6, z + 19, 6);
    const y0 = y + (18.6 - w) * 0.35, back = Math.max(0.4, Math.min((19 - h) / 0.816, 18.6 - w - (y0 - y)) - 0.5);
    return { y0, y1: y0 + w, z0: z, z1: z + h, out, kg, r, c, x0: FX - back, c0: P(FX + 4, y0 + w / 2, z + h / 2), e: spring(out), last: NaN };
  });
  for (const p of parcels) {
    p.g = mk("g", {}, g);
    p.s = solid(p.g);
    p.tape = line(p.g, "");
    p.tag = line(p.g, "");
  }
  function slide(p) {
    const x = FX + p.e.x, m = (p.y0 + p.y1) / 2, [a, b] = rings(p.x0, p.y0, x, p.y1, 1, 0.7);
    put(p.s, prism(P, front, a, b, p.z0, p.z1));
    p.tape.setAttribute("d", [-1.1, 1.1].map((d) => open([P(p.x0 + 0.6, m + d, p.z1), P(x, m + d, p.z1), P(x, m + d, p.z1 - 4)])).join(""));
    p.tag.setAttribute("d", fx(x, p.y1 - 5.6, p.z0 + 2, p.y1 - 1.6, p.z0 + 5, 0.4));
  }

  // the counter: a scale with a parcel on it, and one waiting
  box(g, 66, 42, 84, 96, 0, 24, 1.6);
  for (const y of [45, 62, 79]) line(g, fx(84, y, 4, y + 14, 19, 1));
  box(g, 64, 40, 87, 98, 24, 27, 2, 1);
  box(g, 69, 48, 83, 64, 27, 31, 1.6);
  line(g, fx(83, 51, 28, 61, 30.2, 0.5));
  box(g, 68, 47, 84, 65, 32, 33.6, 1.6);
  box(g, 71, 50, 81, 62, 33.6, 42, 0.8, 0.6);
  line(g, open([P(71, 56, 42), P(81, 56, 42), P(81, 56, 33.6)]) + open([P(76, 50, 42), P(76, 62, 42), P(76, 62, 33.6)]));
  box(g, 69, 74, 83, 92, 27, 33, 0.8, 0.6);
  line(g, open([P(69, 83, 33), P(83, 83, 33), P(83, 83, 27)]));

  const B = register(stage, (dt) => {
    let m = false;
    for (const p of parcels) {
      if (stepS(p.e, dt)) m = true;
      if (p.e.x !== p.last) { p.last = p.e.x; slide(p); }
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    const dist = (q) => Math.hypot(p[0] - q.c0[0], p[1] - q.c0[1]);
    const act = p ? parcels.reduce((b, q, i) => (dist(q) < dist(parcels[b]) ? i : b), 0) : FAV, o = parcels[act];
    parcels.forEach((q, i) => {
      const d = Math.hypot(q.c - o.c, q.r - o.r);
      q.e.t = p ? Math.max(1.5, 42 * reach * Math.max(0.04, 1 - d / 4.6)) : q.out;
      q.s.sil.classList.toggle("hi", i === act);
    });
    read.textContent = p ? o.kg + " kg" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "postofficecounter",
  means: "A post office cut open: the parcel nearest the pointer slides out of its bay and the ones around it follow.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.9, 1],
  tour: [[150, 110], [100, 150], [120, 190], null],
  mount,
});

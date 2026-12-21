/**
 * Windmill home: a round tapering mill with a boat-shaped cap and a gallery,
 * cut open on one side to show three furnished floors. The sails are a dial:
 * the nearest one turns on a spring to point where the pointer is, and is
 * bright. At rest they stand a little off the cross with the top one bright.
 * The slider is how quickly they follow. The hit is the angle round the hub,
 * which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, ringAt, rings, run, seg, rad,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const TOP = 84, R0 = 33, R1 = 20, FLOORS = [0, 30, 57], HUB = 89, RS = 50, PHI = rad(82), OFF = 29, REST = 17, GAL = 27;
const rAt = (z) => R0 + ((R1 - R0) * z) / TOP;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.72);
  const hd = [Math.sin(PHI), -Math.cos(PHI)], hc = [OFF * Math.cos(PHI), OFF * Math.sin(PHI)];
  const at = (a, b) => [hc[0] + hd[0] * a, hc[1] + hd[1] * a, HUB + b]; // a point on the sails' plane
  fit(C, [at(-RS, 0), at(0, RS), at(RS, 0), [46, 46, -4], [33, -33, -4]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (d, cls, p = g) => mk("path", { class: cls, d }, p);
  const on = (deg, z, r = rAt(z)) => P(r * Math.cos(rad(deg)), r * Math.sin(rad(deg)), z);
  const arc = (a0, a1, z, r, n = 24) => Array.from({ length: n + 1 }, (_, i) => on(a0 + ((a1 - a0) * i) / n, z, r));
  const box = (x0, y0, x1, y1, z0, z1, r = 1) => { const [a, i] = rings(x0, y0, x1, y1, r, 0.7); put(solid(g), prism(P, front, a, i, z0, z1)); };

  put(solid(g), prism(P, front, circ(47, 72), circ(45.2, 72), -4, 0));
  // the gallery behind the tower, then the tower itself
  const gr = rAt(GAL) + 11;
  path(poly([...arc(130, 215, GAL, gr), ...arc(215, 130, GAL, 10)]), "sil");
  path(poly(hull(ringAt(P, circ(R0, 64), 0).concat(ringAt(P, circ(R1, 64), TOP)))), "sil");
  // the cut: the wall's edge on the left, the open floors to the right of it
  const A0 = 38, A1 = -48, zs = [0, 20, 40, 60, TOP - 4];
  path(poly([...zs.map((z) => on(A0, z)), ...arc(A0, A1, TOP - 4, rAt(TOP - 4)), ...zs.slice().reverse().map((z) => on(A1, z)), ...arc(A1, A0, 0, R0)]), "");
  const furnish = [
    () => { // kitchen table with two stools
      box(-8, -27, 8, -21, 0, 9); box(5, -17, 9, -13, 0, 6); box(9, -13, 21, -1, 7, 9, 2); path(seg(P(15, -7, 0), P(15, -7, 7)), "nf"); box(21, 2, 25, 6, 0, 6);
    },
    () => { // a bed, its headboard against the wall
      box(-3, -22, -1, -7, 30, 41); box(-1, -22, 17, -7, 30, 35, 1.5); box(0, -20, 4, -9, 35, 37); path(open([P(7, -22, 35), P(7, -7, 35), P(7, -7, 31)]), "nf lo");
    },
    () => { // an armchair under a round window
      box(2, -12, 14, -2, 57, 61, 2); box(2, -12, 5, -2, 61, 69, 1.2); box(4, -12, 14, -9.5, 61, 64, 1);
    },
  ];
  FLOORS.forEach((z, i) => {
    const r = rAt(z) - 2.2;
    if (i) path(poly([...arc(A0, -135, z, r), ...arc(-135, -135, z, 0, 1)]), "fo");
    path(poly([...arc(A0, -45, z - 2.4, r), ...arc(-45, A0, z, r)]), i ? "" : "fo");
    path(open(arc(A0, -132, z, r)), i ? "nf sil" : "nf");
    furnish[i]();
  });
  path(open(zs.map((z) => on(A0 - 7, z, rAt(z) - 1))), "nf lo");
  // the closed side: a door at the foot, the gallery in front, a window over it
  const pane = (a0, a1, z0, z1) => path(poly([...arc(a0, a1, z1, rAt(z1), 6), ...arc(a1, a0, z0, rAt(z0), 6)]), "nf");
  pane(62, 80, 0, 15); pane(94, 106, 9, 16); pane(66, 80, 62, 71);
  path(poly([...arc(A0, 130, GAL, gr), ...arc(130, A0, GAL, rAt(GAL))]), "fo");
  path(open([on(A0, GAL, rAt(GAL)), ...arc(A0, 136, GAL, gr)]), "nf sil");
  path(open(arc(A0, 134, GAL - 2, gr)), "nf lo"); path(open(arc(A0, 130, GAL, rAt(GAL))), "nf lo");
  path(open(arc(A0, 136, GAL + 7, gr)) + [38, 54, 70, 86, 102, 118, 134].map((a) => seg(on(a, GAL, gr), on(a, GAL + 7, gr))).join(""), "nf");
  // the cap
  const cap = [[23, TOP - 1], [22, TOP + 4], [16, TOP + 12], [7, TOP + 17], [2, TOP + 18]];
  path(poly(hull(cap.flatMap(([r, z]) => ringAt(P, circ(r, 48), z)))), "sil");
  path(open(ringAt(P, run(circ(21.6, 48), front), TOP + 4)), "nf lo");
  // the windshaft and the four lattice sails
  const sh = [0, 1].map((k) => circ(3, 20).map((q) => { const t = k ? 1 : 0.62, [x, y, z] = at(q.u, q.v); return P(x - hc[0] * (1 - t), y - hc[1] * (1 - t), z); }));
  path(poly(hull(sh[0].concat(sh[1]))), "sil");
  const sails = [0, 1, 2, 3].map((k) => { const s = mk("g", {}, g); return { k, cloth: path("", "sil", s), bars: path("", "nf lo", s), spar: path("", "nf sil", s) }; });
  path(poly(circ(3.4, 24).map((q) => P(...at(q.u, q.v)))), "sil");

  const turn = spring(0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;
  function draw() {
    if (Math.abs(turn.x - drawn) < 0.02) return;
    drawn = turn.x;
    for (const s of sails) {
      const a = rad(REST + turn.x + s.k * 90), c = Math.cos(a), n = Math.sin(a);
      const q = (t, w) => P(...at(t * c + w * n, t * n - w * c)), bars = [];
      for (let t = 18; t < RS - 2; t += 7) bars.push(seg(q(t, 1.5), q(t, 11)));
      s.cloth.setAttribute("d", poly([q(11, 1.5), q(11, 10), q(12, 11), q(RS - 1, 11), q(RS, 10), q(RS, 1.5)]));
      s.bars.setAttribute("d", bars.join("") + seg(q(11, 6.2), q(RS, 6.2)));
      s.spar.setAttribute("d", poly([q(2, -1), q(RS, -0.8), q(RS, 1.2), q(2, 1.2)]));
    }
  }
  const B = register(stage, (dt) => { const m = stepS(turn, dt); draw(); return m; });
  bag.add(B.unregister);

  const O = P(...at(0, 0)), U = P(...at(1, 0)), V = P(...at(0, 1));
  const near90 = (d) => d - 90 * Math.round(d / 90);
  function retarget() {
    turn.t += near90((over === null ? 0 : over - REST) - turn.t);
    const want = over === null ? 90 + REST : over;
    for (const s of sails) {
      const d = REST + turn.t + s.k * 90 - want, hit = Math.abs(d - 360 * Math.round(d / 360)) < 1;
      s.cloth.classList.toggle("hi", hit); s.spar.classList.toggle("hi", hit);
    }
    read.textContent = over === null ? "rest" : Math.round((over + 360) % 360) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const a = (p[0] - O[0]) / (U[0] - O[0]), b = (p[1] - O[1] - a * (U[1] - O[1])) / (V[1] - O[1]);
      if (Math.hypot(a, b) > 4) { over = (Math.atan2(b, a) * 180) / Math.PI; retarget(); }
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { turn.k = 100 * v; turn.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "windmillhome",
  means: "A windmill turned into a home, cut open to its three floors: the nearest sail turns to point at the pointer.",
  rules: [1, 5, 6, 8],
  range: [0.5, 1, 1.6],
  tour: [[120, 60], [250, 130], [150, 190], null],
  mount,
});

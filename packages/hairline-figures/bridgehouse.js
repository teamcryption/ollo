/**
 * Covered bridge: a timber bridge on two stone piers over a stream, lattice
 * walls along its sides, an arched portal at each end, under a long gabled
 * roof in five lengths. The pointer lifts the roof off: the length over it
 * rises highest, the others less the farther they are, and the beams and
 * far lattice show beneath. At rest the roof is down, its middle bright.
 * The slider is how far the lift spreads.
 *
 * The pattern: a row answering distance (terrain), one spring a length,
 * measured from the lengths' resting middles, which never move.
 */
const {
  Cam, clamp, circ, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 130, W = 36, Z = 15, WALL = 24, EAVE = Z + WALL, RISE = 17, LIFT = 24, N = 5, FAV = 2, OV = 5, PART = (L + 2 * OV) / N;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.92);
  fit(C, [[-14, W + 10, -4], [L + 14, -10, -4], [L + 14, W + 10, -4], [OV, W / 2, EAVE + RISE + LIFT], [-14, -10, 0]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8, p = g) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const line = (d, cls = "nf lo", p = g) => mk("path", { d, class: cls }, p);

  // the ground, the stream across it between its banks, and the two stone piers
  box(-14, -10, L + 14, W + 10, -4, 0, 5, 1.6);
  const bank = (x) => { const o = []; for (let i = 0; i <= 16; i++) o.push(P(x + 2.5 * Math.sin(i * 0.5), -9 + ((W + 18) * i) / 16, 0)); return open(o); };
  line(bank(34) + bank(97), "nf");
  let rip = "";
  for (const [x, y] of [[46, 40], [66, 43], [80, 39], [58, 37]]) { const o = []; for (let i = 0; i <= 10; i++) o.push(P(x + i * 1.2, y + 0.8 * Math.sin(i * 1.2), 0)); rip += open(o); }
  line(rip);
  for (const x of [6, 98]) {
    box(x, -2, x + 26, W + 2, 0, Z - 3, 2, 1.2);
    line(seg(P(x + 2, W + 2, 6), P(x + 24, W + 2, 6)) + seg(P(x + 9, W + 2, 6), P(x + 9, W + 2, 11)) + seg(P(x + 17, W + 2, 1), P(x + 17, W + 2, 6)));
  }
  // the deck, the far wall with its lattice, the tie beams, the near wall
  box(-3, -1, L + 3, W + 1, Z - 3, Z, 1, 1);
  const lattice = (y) => {
    const a = Z + 4, b = EAVE - 4, h = b - a;
    let d = "";
    for (let x = 4 - h; x < L - 4; x += 8) {
      const s = (u0, z0, u1, z1) => { const t0 = Math.max(0, (4 - u0) / h), t1 = Math.min(1, (L - 4 - u0) / h); if (t1 > t0) d += seg(P(u0 + h * t0, y, z0 + (z1 - z0) * t0), P(u0 + h * t1, y, z0 + (z1 - z0) * t1)); };
      s(x, a, x + h, b); s(x, b, x + h, a);
    }
    line(d);
    line(poly([P(4, y, a), P(L - 4, y, a), P(L - 4, y, b), P(4, y, b)]), "nf");
  };
  box(0, 0, L, 3, Z, EAVE, 0.8);
  lattice(3);
  for (let x = 14; x < L; x += 25.5) box(x - 1.5, 3, x + 1.5, W - 3, EAVE - 3, EAVE, 0.4, 0.4);
  box(0, W - 3, L, W, Z, EAVE, 0.8);
  lattice(W);
  // the portal: the end wall, its arched way through, and the dark of the road inside
  box(L - 3, 0, L, W, Z, EAVE, 0.8);
  const way = (x, i) => { const o = [P(x, 6 + i, Z)]; for (let k = 0; k <= 12; k++) { const t = Math.PI * (1 - k / 12); o.push(P(x, W / 2 + (W / 2 - 6 - i) * Math.cos(t), Z + 12 + (9 - i * 0.7) * Math.sin(t))); } o.push(P(x, W - 6 - i, Z)); return poly(o); };
  line(way(L, 0), "");
  line(way(L, 3.5));
  line(seg(P(L, 14, Z), P(L - 1, 15.5, Z + 1)) + seg(P(L, W / 2, Z), P(L, W / 2, Z + 4)));

  const parts = [];
  for (let k = 0; k < N; k++) {
    const el = solid(g), x0 = -OV + k * PART;
    parts.push({ k, x0, x1: x0 + PART, el, gable: line("", "nf", el.g), s: spring(0), last: NaN });
  }
  const mid = W / 2, Y0 = -OV, Y1 = W + OV, LOW = EAVE - 3, TK = 2.2;
  // a length of roof: the near slope, its boards and eave, and its gable end
  function draw(p, z) {
    if (z === p.last) return;
    p.last = z;
    const { x0, x1 } = p, pr = [[Y0, LOW], [mid, EAVE + RISE], [Y1, LOW], [Y1, LOW + TK], [mid, EAVE + RISE + TK], [Y0, LOW + TK]];
    const pts = [];
    for (const x of [x0 + 0.15, x1 - 0.15]) for (const [y, h] of pr) for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; pts.push(P(x, y + 0.6 * Math.cos(a), h + z + 0.6 * Math.sin(a))); }
    let d = seg(P(x0 + 1, Y1, LOW + TK + z), P(x1, Y1, LOW + TK + z)) + open([[Y1, LOW + TK], [mid, EAVE + RISE + TK], [Y0, LOW + TK]].map(([y, h]) => P(x1, y, h + z)));
    for (let i = 1; i < 4; i++) d += seg(P(x0 + (PART * i) / 4, Y1 - 0.5, LOW + TK + z + 0.4), P(x0 + (PART * i) / 4, mid, EAVE + RISE + TK + z));
    put(p.el, { sil: poly(hull(pts)), crease: d });
    p.gable.setAttribute("d", poly([[Y1 - 4, LOW + 1.6], [mid, EAVE + RISE - 1], [Y0 + 4, LOW + 1.6]].map(([y, h]) => P(x1, y, h + z))) + (p.k === N - 1 ? poly(circ(3, 20).map((q) => P(x1, mid + q.u, EAVE + 5 + z + q.v))) : ""));
  }
  const B = register(stage, (dt) => {
    let moving = false;
    for (const p of parts) { if (stepS(p.s, dt)) moving = true; draw(p, Math.max(0, p.s.x)); }
    return moving;
  });
  bag.add(B.unregister);

  const mids = parts.map((p) => P((p.x0 + p.x1) / 2, W, EAVE));
  function move(p) {
    let a = -1;
    if (p) { a = 0; mids.forEach((m, k) => { if (Math.abs(m[0] - p[0]) < Math.abs(mids[a][0] - p[0])) a = k; }); if (Math.abs(mids[a][1] - p[1]) > 95) a = -1; }
    parts.forEach((q, k) => {
      const d = a < 0 ? 0 : Math.abs(mids[k][0] - p[0]);
      q.s.t = a < 0 ? 0 : LIFT * (0.12 + 0.88 * (1 - clamp((d - 12) / reach, 0, 1)));
      q.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : Math.round(26 * clamp((p[0] - mids[0][0]) / (mids[N - 1][0] - mids[0][0]), 0, 1)) + " m";
    B.wake();
  }
  move(null);
  bag.add(pointer(stage, { move, leave: () => move(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "bridgehouse",
  means: "A timber covered bridge with lattice walls: its roof lifts off where the pointer is, less the farther along, to show the beams.",
  rules: [1, 3, 5, 6],
  range: [90, 170, 300],
  tour: [[87, 116], [176, 161], [264, 205], null],
  mount,
});

/**
 * Town hall: a hall with stepped gables and a steep roof, a tall clock tower
 * at its left end under a pointed spire, a balcony over the great doors and a
 * flag on the ridge. The pointer's place along the front is the time of
 * day: the hands on both dials turn to it, the shutters and the great doors
 * nearest the pointer swing open, and with the doors the tower's head rises
 * off its belfry to show the bell, and the flag climbs. At rest it is ten o'clock,
 * the near dial bright, one window open. The slider is how far one opening's
 * reach spreads along the front.
 *
 * The pattern: continuous values on springs; the hit is the place across the
 * front wall, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, fillet, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const T = 28, W = 106, D = 38, Z = 4, EAVE = 46, RIDGE = 74, ST = 60, TT = 88, RISE = 18, DX = 67, REST = 10;
const SH = [38, 52, 82, 96];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let spread = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-6, -4, 0], [W + 6, -4, 0], [-6, D + 20, 0], [W + 6, D + 20, 0], [T / 2, 22, TT + 38 + RISE * 0.6]], 200, 165);
  const P = proj(C), front = facing(C);
  let g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, z0, z1, r = 1.1, b = 1) => { const [a, i] = rings(x0, y0, x1, y1, r, b), s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const mark = (d, cls) => mk("path", { d, class: cls }, g);
  const onY = (ring, y) => poly(ring.map((q) => P(q.u, y, q.v))), onX = (ring, x) => poly(ring.map((q) => P(x, q.u, q.v)));
  const soft = (pts, r) => poly(fillet(pts, pts.map(() => r), 3));
  const arch = (a, b, z0, z1) => { const r = (b - a) / 2, m = (a + b) / 2, out = [{ u: a, v: z0 }]; for (let i = 0; i <= 14; i++) { const t = Math.PI * (1 - i / 14); out.push({ u: m + r * Math.cos(t), v: z1 - r + r * Math.sin(t) }); } out.push({ u: b, v: z0 }); return out; };

  block(-6, -4, W + 6, D + 20, 0, Z, 5, 1.6);
  // the tower: shaft, a corbelled clock stage with a dial on each seen face, and the spire
  block(0, 8, T, D + 4, Z, ST);
  mark(onY(arch(10, 18, Z, 20), D + 4) + onY(arch(11, 17, 27, 38), D + 4) + onY(arch(11, 17, 43, 54), D + 4), "nf");
  const belfry = [0, 1, 2].map(() => solid(g)), bell = mark("", "sil"), lip = mark("", "nf lo"), near = solid(g), base = g, head = mk("g", {}, g);
  g = head;
  block(-2, 6, T + 2, D + 6, ST, TT);
  const DR = 10.4, cz = 74, cx = T / 2, cy = 22 + 1, FY = D + 6, FX = T + 2;
  const dial = mark(onY(circ(DR, 44).map((q) => ({ u: cx + q.u, v: cz + q.v })), FY), "nf");
  mark(onX(circ(DR, 44).map((q) => ({ u: cy + q.u, v: cz + q.v })), FX), "nf");
  let ticks = "";
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); ticks += seg(P(cx + 8 * c, FY, cz + 8 * s), P(cx + 9.2 * c, FY, cz + 9.2 * s)) + seg(P(FX, cy + 8 * c, cz + 8 * s), P(FX, cy + 9.2 * c, cz + 9.2 * s)); }
  mark(ticks, "nf lo");
  const hands = mark("", "nf sil"), hour = mark("", "nf sil");
  block(-4, 4, T + 4, D + 8, TT, TT + 3);
  const sq = (r, c) => rrect(cx - r, cy - r, cx + r, cy + r, c, 4);
  mark(poly(hull(ringAt(P, sq(15, 1), TT + 3).concat(ringAt(P, sq(0.9, 0.8), TT + 34)))), "sil");
  mark(seg(P(cx + 14.4, cy + 14.4, TT + 4), P(cx + 1, cy + 1, TT + 33)), "nf lo");
  const tp = P(cx, cy, TT + 35.5); mark(poly(circ(2.2, 18).map((q) => [tp[0] + q.u, tp[1] + q.v])), "sil");

  g = base;

  // the hall: the roof between two stepped gables, then the walls under it
  const gable = [[D, EAVE - 3], [D, EAVE + 5], [D - 5, EAVE + 5], [D - 5, EAVE + 13], [D - 10, EAVE + 13], [D - 10, EAVE + 21], [D - 15, EAVE + 21], [D - 15, EAVE + 30]];
  const step = gable.concat(gable.map(([y, z]) => [D - y, z]).reverse());
  block(T, 0, W, D, Z, EAVE);
  mark(poly([P(T, D + 1.5, EAVE - 1), P(W - 3, D + 1.5, EAVE - 1), P(W - 3, D / 2, RIDGE), P(T, D / 2, RIDGE)]), "sil");
  let tiles = "";
  for (const t of [0.25, 0.5, 0.75]) tiles += seg(P(T + 1, D + 1.5 - t * (D / 2 + 1.5), EAVE - 1 + t * (RIDGE - EAVE + 1)), P(W - 4, D + 1.5 - t * (D / 2 + 1.5), EAVE - 1 + t * (RIDGE - EAVE + 1)));
  mark(tiles, "nf lo");
  // the end wall with its crow steps: its thickness first, then its face
  const gx = (x) => step.map(([y, z]) => P(x, y, z));
  for (const x of [W - 4, W - 2.6, W - 1.3]) mark(soft(gx(x), 0.5), x === W - 4 ? "sil" : "fo");
  for (let i = 0; i < gable.length; i++) { const [y, z] = gable[i]; if (i) mark(soft([P(W - 4, y, z), P(W, y, z), P(W, ...gable[i - 1]), P(W - 4, ...gable[i - 1])], 0.4), "sil"); if (i % 2) continue; if (i) mark(soft([P(W - 4, D - y, gable[i - 1][1]), P(W, D - y, gable[i - 1][1]), P(W, D - gable[i - 1][0], gable[i - 1][1]), P(W - 4, D - gable[i - 1][0], gable[i - 1][1])], 0.4), "sil"); }
  mark(poly(gx(W)), "fo");
  mark(open(gx(W)), "nf sil");
  mark(onX(circ(5, 28).map((q) => ({ u: D / 2 + q.u, v: EAVE + 11 + q.v })), W) + onX(arch(6, 13, 27, 40), W) + onX(arch(25, 32, 27, 40), W) + onX(arch(6, 13, 8, 20), W) + onX(arch(25, 32, 8, 20), W), "nf");

  const fx = W - 2, fy = D / 2, pole = solid(g), disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  put(pole, prism(P, front, disc(fx, fy, 0.8, 12), null, EAVE + 30, EAVE + 68));
  const flag = mark("", "sil");

  // the front: shuttered windows above, arched ones below, the great doorway
  mark(SH.map((x) => onY(arch(x - 4, x + 4, 10, 22), D)).join("") + onY(arch(DX - 8, DX + 8, Z + 3, 25), D), "nf");
  const wins = SH.map((x) => {
    mark(onY(rrect(x - 3.6, 29, x + 3.6, 41, 0.5, 2), D) + seg(P(x, D, 29), P(x, D, 41)), "nf");
    return { x, leaf: [mark("", "sil"), mark("", "sil")], u: spring(0), last: NaN };
  });
  block(DX - 13, D, DX + 13, D + 13, Z, Z + 1.5); block(DX - 11, D, DX + 11, D + 9, Z + 1.5, Z + 3);
  const doors = { x: DX, leaf: [mark("", "sil"), mark("", "sil")], rail: mark("", "nf lo"), u: spring(0), last: NaN };
  // the balcony over the doors, its tall window, and the flag
  mark(onY(arch(DX - 5, DX + 5, 29, 43), D) + seg(P(DX, D, 29), P(DX, D, 43)), "nf");
  block(DX - 12, D, DX + 12, D + 8, 27, 29);
  let bal = "";
  for (let i = 0; i <= 7; i++) bal += seg(P(DX - 11 + i * 3.14, D + 7, 29), P(DX - 11 + i * 3.14, D + 7, 35));
  for (let i = 0; i < 3; i++) bal += seg(P(DX + 11, D + 1 + i * 2, 29), P(DX + 11, D + 1 + i * 2, 35));
  mark(bal, "nf lo");
  mark(open([P(DX - 11, D, 35), P(DX - 11, D + 7, 35), P(DX + 11, D + 7, 35), P(DX + 11, D, 35)]), "nf sil");

  const h = spring(REST);
  let lastH = NaN;
  function drawLeaves(w, hw, z0, z1, arched) {
    const a = w.u.x * 1.9;
    [-1, 1].forEach((s, i) => {
      const at = (t, z) => P(w.x + s * hw - s * t * hw * Math.cos(a), D + 0.4 + t * hw * Math.sin(a), z);
      const top = []; for (let j = 0; j <= 8; j++) { const t = j / 8; top.push(at(t, arched ? z1 - hw + hw * Math.sqrt(1 - (1 - t) ** 2) : z1)); }
      w.leaf[i].setAttribute("d", poly([at(0, z0), ...top, at(1, z0)]));
      if (w.rail) w["r" + i] = poly([at(0.2, z0 + 2), at(0.2, z0 + 9), at(0.8, z0 + 9), at(0.8, z0 + 2)]);
    });
    if (w.rail) w.rail.setAttribute("d", w.r0 + w.r1);
  }
  function drawTime(t) {
    const m = Math.PI / 2 - t * 2 * Math.PI, k = Math.PI / 2 - (t / 12) * 2 * Math.PI;
    const arm = (a, l) => seg(P(cx, FY, cz), P(cx + l * Math.cos(a), FY, cz + l * Math.sin(a))) + seg(P(FX, cy, cz), P(FX, cy - l * Math.cos(a), cz + l * Math.sin(a)));
    hands.setAttribute("d", arm(m, 7.6)); hour.setAttribute("d", arm(k, 5));
  }
  /** The tower's head `u` of the way up off its belfry, and the flag as far up its pole. */
  function drawHead(u) {
    const up = RISE * u, z = ST + up;
    head.setAttribute("transform", `translate(0 ${(P(0, 0, 0)[1] - P(0, 0, up)[1]) * -1})`);
    const post = (s, x, y) => put(s, prism(P, front, ...rings(x - 2, y - 2, x + 2, y + 2, 0.8, 0.6), ST, z));
    post(belfry[0], 4, 12); post(belfry[1], T - 4, 12); post(belfry[2], 4, D); post(near, T - 4, D);
    const prof = [[8.6, 0.06], [7.4, 0.2], [5.4, 0.5], [4.6, 0.74], [2.4, 0.88]];
    bell.setAttribute("d", up < 1 ? "" : poly(hull(prof.flatMap(([rr, w]) => ringAt(P, disc(cx, cy + 2, rr, 28), ST + up * w)))));
    lip.setAttribute("d", up < 1 ? "" : poly(ringAt(P, disc(cx, cy + 2, 7.4, 28), ST + up * 0.2)));
    const zt = EAVE + 50 + 17 * u, top = [], low = [];
    for (let i = 0; i <= 14; i++) { const v = i / 14, q = 0.6 + 19 * v, w = Math.sin(v * 5.6 + u * 4) * 1.8 * v; top.push(P(fx + q + w, fy - q + w, zt)); low.push(P(fx + q + w, fy - q + w, zt - 14)); }
    flag.setAttribute("d", poly(top.concat(low.reverse())));
  }

  const B = register(stage, (dt) => {
    let moving = stepS(h, dt);
    if (h.x !== lastH) { lastH = h.x; drawTime(h.x); }
    for (const w of [...wins, doors]) {
      if (stepS(w.u, dt)) moving = true;
      if (w.u.x === w.last) continue;
      w.last = w.u.x;
      if (w === doors) { drawLeaves(w, 7, Z + 3, 24, true); drawHead(clamp(w.u.x, 0, 1.1)); } else drawLeaves(w, 3.6, 29, 41, false);
    }
    return moving;
  });
  bag.add(B.unregister);

  const o = P(0, D, 20), ux = P(1, D, 20)[0] - o[0];
  function leave() {
    h.t = REST; doors.u.t = 0; wins.forEach((w, k) => { w.u.t = [0, 0.85, 0.25, 0][k]; });
    dial.classList.add("hi"); for (const l of doors.leaf) l.classList.remove("hi");
    read.textContent = "rest"; B.wake();
  }
  function move([sx, sy]) {
    const x = (sx - o[0]) / ux;
    if (x < -14 || x > W + 42 || sy < 8 || sy > 314) return leave();
    const px = clamp(x, 0, W), t = 7 + (px / W) * 12, near = (c) => clamp(1.25 - Math.abs(c - px) / spread, 0, 1);
    h.t = Math.round(t * 4) / 4;
    doors.u.t = near(DX); wins.forEach((w) => { w.u.t = near(w.x); });
    const open = doors.u.t > 0.3; dial.classList.toggle("hi", !open); for (const l of doors.leaf) l.classList.toggle("hi", open);
    read.textContent = Math.floor(h.t) + " h";
    B.wake();
  }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { spread = v; }, destroy: bag.dispose };
}

hairline({
  name: "townhall",
  means: "A gabled town hall: along its front the clock turns through the day; by the doors they open and the tower rises off its bell.",
  rules: [1, 3, 5, 8],
  range: [24, 36, 60],
  tour: [[130, 180], [200, 220], [250, 240], null],
  mount,
});

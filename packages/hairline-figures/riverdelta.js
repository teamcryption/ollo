/**
 * River valley: a river coming down out of the hills, winding through ploughed
 * fields and under an arched bridge, and parting round an island into the sea.
 * The pointer is where the river is drawn to: its bends shift that way, less
 * with distance, and stay put at the bridge. At rest it winds gently and the
 * bridge is bright. The slider is how far a bend can wander.
 *
 * The pattern: a line answering with falloff (terrain), a spring per station
 * along it; the hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, ringAt, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const LX = 112, LY = 142, MID = 55, BRIDGE = 45, SEA = -6;
const TAU = Math.PI * 2;
const ballAt = ([cx, cy], R) => ({
  sil: poly(Array.from({ length: 30 }, (_, i) => [cx + R * Math.cos(i / 30 * TAU), cy + R * Math.sin(i / 30 * TAU)])),
  crease: open(Array.from({ length: 9 }, (_, i) => { const a = -1.5 + i * 0.2; return [cx + 0.7 * R * Math.cos(a), cy + 0.7 * R * Math.sin(a)]; })),
});
const coast = (x) => 115 + 4 * Math.sin(x / 13) + 2 * Math.sin(x / 6 + 1);
const NODES = Array.from({ length: 17 }, (_, i) => 18 + i * 6);
const rest = (y) => 11 * Math.sin((y - BRIDGE) / 13.5) * clamp((118 - y) / 22, 0.25, 1);
const pin = (y) => clamp((y - BRIDGE - 3) / 20, 0, 1) ** 1.2;

/** Any ground outline [x, y] stood from z0 to z1: near walls first, then the top, bright outside and dim inside. */
function land(parent, P, pts, z0, z1) {
  pts = pts.filter((p, i) => { const q = pts[(i + 1) % pts.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.02; });
  const n = pts.length, at = (i, z) => P(pts[i % n][0], pts[i % n][1], z);
  const area = pts.reduce((s, p, i) => { const q = pts[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  const near = pts.map((p, i) => { const q = pts[(i + 1) % n]; return ((q[1] - p[1]) - (q[0] - p[0])) * Math.sign(area) > 0; });
  const runs = [], st = near.findIndex((v, i) => v !== near[(i + n - 1) % n]);
  for (let j = 0; j < n;) { const a = st + j, v = near[a % n]; let m = 0; while (j + m < n && near[(a + m) % n] === v) m++; runs.push({ v, ids: Array.from({ length: m + 1 }, (_, t) => a + t) }); j += m; }
  for (const r of runs) if (r.v) {
    const low = r.ids.map((i) => at(i, z0)), top = r.ids.map((i) => at(i, z1));
    mk("path", { class: "fo", d: poly(top.concat(low.slice().reverse())) }, parent);
    mk("path", { class: "nf sil", d: open([top[0], ...low, top[top.length - 1]]) }, parent);
  }
  mk("path", { class: "fo", d: poly(pts.map((_, i) => at(i, z1))) }, parent);
  for (const r of runs) mk("path", { class: r.v ? "nf lo" : "nf sil", d: open(r.ids.map((i) => at(i, z1))) }, parent);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer(), S = 1.7;
  let far = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, 0, -11], [LX, LY, -11], [LX, 0, -11], [0, LY, -11], [14, 14, 50]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, LX, LY, 8, 1.4);
  put(solid(g), prism(P, front, br, bi, -11, SEA));
  const shore = Array.from({ length: 41 }, (_, i) => [LX - i * LX / 40, coast(LX - i * LX / 40)]);
  land(g, P, fillet([[0, 0], [LX, 0], ...shore], [8, 8, ...shore.map(() => 0)], 5), SEA, 0);

  // the fields: rounded plots, each ploughed its own way
  const plot = (x0, y0, x1, y1, along) => {
    const r = rings(x0, y0, x1, y1, 3, 2);
    let d = "";
    if (along) for (let x = x0 + 4; x < x1 - 1; x += 4) d += seg(P(x, y0 + 3, 0), P(x, y1 - 3, 0));
    else for (let y = y0 + 4; y < y1 - 1; y += 4) d += seg(P(x0 + 3, y, 0), P(x1 - 3, y, 0));
    mk("path", { class: "sil", d: poly(ringAt(P, r[0], 0)) }, g); mk("path", { class: "nf lo", d }, g);
  };
  plot(5, 64, 27, 84, true); plot(5, 88, 27, 107, false); plot(84, 60, 107, 79, false); plot(84, 83, 107, 106, true);
  mk("path", { class: "nf lo", d: open([P(34, 42, 0), P(38, 42, 0)]) + open([P(33, 48, 0), P(38, 48, 0)]) + open([P(76, 42, 0), P(LX, 42, 0)]) + open([P(76, 48, 0), P(LX, 48, 0)]) }, g);

  const peak = (x, y, r, h) => {
    const el = solid(g), at = (q, z) => circ(q, 40).map((p) => P(x + p.u, y + p.v, z));
    el.sil.setAttribute("d", poly(hull([[1, 0], [0.86, 0.2], [0.62, 0.55], [0.38, 0.83], [0.16, 0.97], [0.04, 1]].flatMap(([q, z]) => at(r * q, h * z)))));
    el.cr.setAttribute("d", open([P(x + r * 0.2, y + r * 0.02, h * 0.9), P(x + r * 0.42, y + r * 0.2, h * 0.62), P(x + r * 0.4, y + r * 0.42, h * 0.42), P(x + r * 0.62, y + r * 0.5, h * 0.2)]));
  };
  peak(40, 15, 14, 24); peak(19, 17, 18, 44); peak(74, 14, 15, 35); peak(95, 15, 14, 22); peak(16, 41, 14, 22);

  // the river: one opaque band laid over the land and down its mouth into the sea
  const bed = mk("path", { class: "fo" }, g), bankL = mk("path", { class: "nf sil" }, g), bankR = mk("path", { class: "nf sil" }, g), flow = mk("path", { class: "nf lo" }, g);
  const tree = (x, y, r, h) => {
    const [t, ti] = rings(x - 1, y - 1, x + 1, y + 1, 1, 0.4);
    put(solid(g), prism(P, front, t, ti, 0, h)); put(solid(g), ballAt(P(x, y, h + r * 0.7), r * S));
  };

  // the bridge: a level deck on one arch, standing over the pinned reach
  {
    const x0 = 37, x1 = 73, y0 = 40.5, y1 = 49.5, arch = Array.from({ length: 17 }, (_, i) => { const a = Math.PI * i / 16; return [MID + 12.5 * Math.cos(a), 8 * Math.sin(a)]; });
    const top = [[x0, 4], [43, 9.5], [MID, 11.5], [67, 9.5], [x1, 4]], f = (y) => ([x, z]) => P(x, y, z);
    const crown = Array.from({ length: 21 }, (_, i) => { const x = x0 + (x1 - x0) * i / 20; return [x, 11.5 - 8.5 * ((x - MID) / 18) ** 2]; });
    mk("path", { class: "sil", d: poly(hull(crown.flatMap((c) => [f(y0)(c), f(y1)(c)]).concat([f(y1)([x1, 0]), f(y0)([x1, 0])]))) }, g);
    mk("path", { class: "nf lo", d: open(crown.map(f(y0 + 1.6))) }, g);
    mk("path", { class: "sil bridge", d: poly(crown.map(f(y1)).concat([f(y1)([x1, 0])], arch.map(f(y1)), [f(y1)([x0, 0])])) }, g);
  }
  const face = g.querySelector(".bridge");
  // willows that stand on the banks and go where the banks go, the far side behind the island
  const rider = (y, side, r, h) => { const trunk = solid(g), crown = solid(g); return { y, side, r, h, trunk, crown }; };
  const willows = [[60, -1, 4.6, 5], [74, -1, 5.6, 6], [92, -1, 5, 5]].map((q) => rider(...q));
  const eyot = fillet([[55, 98], [62, 110], [61, 124], [55, 130], [48, 124], [48, 110]], [2, 8, 6, 6, 6, 8], 6);
  land(g, P, eyot, SEA, 0);
  tree(55, 117, 5.4, 5);
  willows.push(...[[68, 1, 5, 5], [97, 1, 5.6, 6]].map((q) => rider(...q)));
  mk("path", { class: "nf lo", d: [[80, 128, 14], [90, 135, 12], [6, 124, 8]].map(([x, y, l]) => seg(P(x, y, SEA), P(x + l, y, SEA))).join("") }, g);
  // a barn at the roadside, and a sail at sea, tacking across as the river swings
  {
    const x0 = 90, x1 = 105, y0 = 49.5, y1 = 57.5, pr = (x, y, z) => P(x, y, z), w = 9, rf = 15, ym = (y0 + y1) / 2;
    const gable = (x) => [pr(x, y0, 0), pr(x, y0, w), pr(x, ym, rf), pr(x, y1, w), pr(x, y1, 0)];
    mk("path", { class: "sil", d: poly(hull(gable(x0).concat(gable(x1)))) }, g);
    mk("path", { class: "nf lo", d: open([pr(x0, y1, w), pr(x1, y1, w), pr(x1, ym, rf)]) + open([pr(x1, ym - 2, 0), pr(x1, ym - 2, 6), pr(x1, ym + 2, 6), pr(x1, ym + 2, 0)]) }, g);
  }
  const sail = mk("g", {}, g), boatD = [0, 1].map(() => mk("path", { class: "sil" }, sail));
  function boat(bx) {
    const by = 135, b = (u, v, z) => P(bx + u, by + v, SEA + z);
    boatD[0].setAttribute("d", poly(hull([[-9, 0, 3.5], [8, -3, 3], [8, 3, 3], [2, 3.4, 3], [2, -3.4, 3], [-6, 0, 0], [7, 2, 0], [7, -2, 0]].map((q) => b(...q)))));
    boatD[1].setAttribute("d", poly(fillet([b(0.6, 0, 5), b(0.6, 0, 25), b(9, 0, 5)], [1, 1, 1])) + poly(fillet([b(-1, 0, 6), b(-1, 0, 21), b(-8, 0, 6)], [1, 1, 1])));
  }

  const st = NODES.map((y) => spring(rest(y)));
  let last = "", over = null;
  function draw() {
    const key = st.map((s) => s.x.toFixed(2)).join();
    if (key === last) return;
    last = key;
    boat(clamp(24 - 1.9 * (st[10].x - rest(NODES[10])), 14, 84));
    const L = [], Rr = [], M = [], n = NODES.length;
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) {
      const t = k / 4, a = st[Math.max(0, i - 1)].x, b = st[i].x, c = st[i + 1].x, d = st[Math.min(n - 1, i + 2)].x;
      const off = 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3), y = NODES[i] + 6 * t;
      M.push([MID + off, y, 3.8 + 5.4 * clamp((y - 18) / 40, 0, 1) + 10 * clamp((y - 76) / 38, 0, 1) ** 1.7]);
    }
    M.forEach(([x, y, w], i) => { const p = M[Math.max(0, i - 1)], q = M[Math.min(M.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), ny = -(q[0] - p[0]) / l * 0.75 * clamp((104 - y) / 26, 0, 1), nx = Math.sqrt(1 - ny * ny); L.push([x - nx * w, y - ny * w]); Rr.push([x + nx * w, y + ny * w]); });
    const trim = (b) => { const k = b.findIndex(([x, y]) => y >= coast(x)), o = (k < 0 ? b : b.slice(0, k)), e = o[o.length - 1]; o.push([e[0], coast(e[0])]); return o; };
    const l = trim(L), r = trim(Rr), g0 = ([x, y]) => P(x, y, 0), le = l[l.length - 1], re = r[r.length - 1];
    const foot = ([x, y]) => P(x, y + 0.8, SEA - 0.4);
    bed.setAttribute("d", poly([...l.map(g0), foot(le), foot(re), ...r.map(g0).reverse()]));
    bankL.setAttribute("d", open([...l.map(g0), P(le[0], le[1], SEA)])); bankR.setAttribute("d", open([...r.map(g0), P(re[0], re[1], SEA)]));
    const run = (a, b, v) => open(M.slice(a, b).map(([x, y, w]) => P(x + v * w, y, 0)));
    flow.setAttribute("d", run(4, 14, 0.1) + run(27, 42, -0.35) + run(34, 50, 0.3));
    for (const q of willows) {
      const [x, , w] = M[Math.round((q.y - NODES[0]) / 1.5)], cx = x + q.side * (w + 5.5), [t, ti] = rings(cx - 1, q.y - 1, cx + 1, q.y + 1, 1, 0.4);
      put(q.trunk, prism(P, front, t, ti, 0, q.h)); put(q.crown, ballAt(P(cx, q.y, q.h + q.r * 0.7), q.r * S));
    }
  }

  const B = register(stage, (dt) => { let m = false; for (const s of st) if (stepS(s, dt)) m = true; draw(); return m; });
  bag.add(B.unregister);
  function aim() {
    let most = 0;
    const py = over ? clamp(over[1], 74, 96) : 0; // above the bridge the rock holds it: the bend below answers
    NODES.forEach((y, i) => {
      const r = rest(y), pull = over ? (clamp(over[0] - MID, -far, far) - r) * Math.exp(-(((y - py) / 22) ** 2)) : 0;
      st[i].t = r + pull * pin(y) * clamp((122 - y) / 20, 0, 1);
      most = Math.max(most, Math.abs(st[i].t - r));
    });
    face.classList.toggle("hi", !over);
    for (const b of [bankL, bankR]) b.classList.toggle("hi", !!over);
    read.textContent = over ? Math.round(most) * 10 + " m" : "rest";
    B.wake();
  }
  aim();
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { const [x, y] = unproj(C, sx, sy, 0); over = x > -6 && x < LX + 6 && y > -6 && y < LY + 6 ? [x, y] : null; aim(); },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { far = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "riverdelta",
  means: "A river from the hills to the sea: its bends and bankside trees shift toward the pointer, and hold at the bridge.",
  rules: [1, 3, 5, 6],
  range: [13, 23, 26],
  tour: [[213, 205], [130, 165], [240, 195], null],
  mount,
});

/**
 * Race circuit: a winding ribbon of track on one slab, with a pit building and
 * its garages along the main straight, a covered grandstand down the side, a
 * start gantry over the line and kerbs in the bends. Three cars run the lap to
 * the place the pointer asks for, the leader bright, laying tyre marks from
 * the line. At rest they are rounding the first bend. The slider is how far
 * apart the cars run.
 *
 * The pattern: one position on a closed loop, going the short way round.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 188, H = 154, S = 1.3, HW = 7, REST = 0.145, KM = 5.4;
const VIA = [[92, 32], [150, 32], [173, 46], [165, 68], [130, 70], [110, 86], [126, 104], [164, 106], [173, 126], [150, 141], [98, 138], [78, 116], [82, 88], [66, 70], [51, 86], [55, 122], [42, 139], [28, 124], [27, 62], [42, 35]];
/** The centre line: a Catmull–Rom loop resampled to N even steps, each with its normal and its bend. */
const N = 360, LINE = (() => {
  const raw = [], n = VIA.length;
  for (let i = 0; i < n; i++) for (let j = 0; j < 40; j++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => VIA[(i + k + n) % n]), t = j / 40;
    raw.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)));
  }
  const len = [0];
  for (let i = 1; i <= raw.length; i++) len.push(len[i - 1] + Math.hypot(raw[i % raw.length][0] - raw[i - 1][0], raw[i % raw.length][1] - raw[i - 1][1]));
  const total = len[raw.length];
  let k = 0;
  const pts = Array.from({ length: N }, (_, i) => { const s = total * i / N; while (len[k + 1] < s) k++; const u = (s - len[k]) / (len[k + 1] - len[k]), a = raw[k], b = raw[(k + 1) % raw.length]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; });
  const dir = pts.map((_, i) => { const a = pts[(i + N - 2) % N], b = pts[(i + 2) % N]; return Math.atan2(b[1] - a[1], b[0] - a[0]); });
  const bend = pts.map((_, i) => { let d = dir[(i + 6) % N] - dir[(i + N - 6) % N]; d = Math.atan2(Math.sin(d), Math.cos(d)); return d; });
  return { pts, dir, bend, total };
})();
/** A point v to the side of the line at lap fraction t. */
function on(t, v) {
  const f = (((t % 1) + 1) % 1) * N, i = Math.floor(f) % N, j = (i + 1) % N, u = f - Math.floor(f), a = LINE.pts[i], b = LINE.pts[j];
  const d = LINE.dir[i] + Math.atan2(Math.sin(LINE.dir[j] - LINE.dir[i]), Math.cos(LINE.dir[j] - LINE.dir[i])) * u;
  return [a[0] + (b[0] - a[0]) * u - Math.sin(d) * v, a[1] + (b[1] - a[1]) * u + Math.cos(d) * v, d];
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[0, H, -7], [W, 0, -7], [W, H, -7], [0, 0, 30], [10, 60, 40]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (d, cls = "", to = g) => mk("path", { d, class: cls }, to);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, to = g) => { const [o, i] = rings(x0, y0, x1, y1, r, 0.8), s = solid(to); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const onY = (y, x0, z0, x1, z1, r = 0.8, cls = "nf lo") => path(poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v))), cls);
  const all = Array.from({ length: N }, (_, i) => i), side = (v) => all.map((i) => { const [x, y] = on(i / N, v); return P(x, y, 0); });
  const tree = (x, y, r, to = g) => { path(seg(P(x, y, 0), P(x, y, 7)), "nf", to); const [a, b] = P(x, y, 7 + r * 0.9); path(poly(Array.from({ length: 24 }, (_, i) => [a + r * S * Math.cos(i * Math.PI / 12), b + r * S * 1.1 * Math.sin(i * Math.PI / 12)])), "sil", to); };

  box(0, 0, W, H, -7, 0, 12);
  // the pit building: seven garages, a glazed upper floor, a control tower
  box(48, 4, 146, 18, 0, 12, 1); box(46, 3, 148, 20, 12, 14, 1); box(62, 5, 146, 16, 14, 22, 1); box(60, 3, 148, 18, 22, 24, 1); box(48, 4, 61, 17, 14, 36, 1.5); box(46, 2, 63, 19, 36, 39, 1.5);
  for (let i = 0; i < 7; i++) onY(18, 52 + i * 13.4, 0.5, 62 + i * 13.4, 9.5);
  for (let i = 0; i < 6; i++) onY(16, 65 + i * 13.4, 16, 75 + i * 13.4, 20.5);
  onY(17, 50, 28, 59, 34);
  // the grandstand: five rows facing the track, a roof on rear posts
  for (let i = 4; i >= 0; i--) box(13 - i * 3, 44, 16 - i * 3 + 1, 124, 0, 5 + i * 4, 0.6);
  for (const y of [64, 84, 104]) path(open([0, 1, 2, 3, 4].flatMap((i) => [P(17 - i * 3, y, 5 + i * 4), P(14 - i * 3, y, 5 + i * 4)])), "nf lo");
  for (const y of [46, 84, 122]) path(seg(P(2, y, 21), P(2, y, 35)), "nf");
  box(0, 41, 15, 127, 35, 37.5, 1.5);
  // a lake in the infield
  const lake = fillet([[118, 47], [146, 47], [150, 56], [126, 58], [104, 68], [94, 60]], [5, 5, 5, 6, 5, 5], 6).map(([x, y]) => P(x, y, 0));
  path(poly(lake), "nf");
  path(seg(P(112, 56, 0), P(126, 52, 0)) + seg(P(128, 53, 0), P(140, 52, 0)), "nf lo");
  // the track: two edges, kerbs where it bends, the line and the grid
  path(poly(side(-HW)) + poly(side(HW)), "nf sil");
  const kerb = [];
  for (const s of [-1, 1]) for (const i of all) {
    if (Math.abs(LINE.bend[i]) < 0.42) continue;
    const a = on(i / N, s * HW), b = on(i / N, s * (HW + 2.6)), c = on((i + 1) / N, s * (HW + 2.6));
    kerb.push(seg(P(b[0], b[1], 0), P(c[0], c[1], 0)));
    if (i % 2) kerb.push(seg(P(a[0], a[1], 0), P(b[0], b[1], 0)));
  }
  path(kerb.join(""), "nf");
  const cross = (t, v0 = -HW, v1 = HW) => { const a = on(t, v0), b = on(t, v1); return seg(P(a[0], a[1], 0), P(b[0], b[1], 0)); };
  path(cross(0) + cross(0.005), "nf");
  path([1, 2, 3, 4].map((i) => cross(-0.012 * i, i % 2 ? 1 : -5, i % 2 ? 5 : -1)).join(""), "nf lo");
  const marks = path("", "nf");

  const cars = mk("g", {}, svg), over = mk("g", {}, svg);
  // the start gantry, over the cars; then the trees in front
  box(91, 22, 94, 25, 0, 24, 0.6, g);
  box(91, 40, 94, 43, 0, 24, 0.6, over); box(89.5, 21, 95.5, 44, 24, 29, 0.8, over);
  path([27, 32.5, 38].map((y) => poly(circ(1.6, 14).map((q) => P(95.5, y + q.u, 26.5 + q.v)))).join(""), "nf lo", over);
  tree(80, 54, 5.5, over); tree(146, 86, 5.5, over); tree(158, 87, 6, over); tree(116, 124, 6, over); tree(134, 124, 5, over); tree(18, 144, 5, over);

  /** One open-wheeler: wings, four wheels, a tapering tub and an airbox, painted far to near. */
  const PARTS = ["rear", "w1", "w2", "w3", "w4", "nose", "tub", "pod", "air"];
  const team = [0, 1, 2].map((i) => { const s = mk("g", {}, cars); return { g: s, el: Object.fromEntries(PARTS.map((k) => [k, path("", i ? "" : "hi", s)])) }; });
  function drive(m, t, v) {
    const [x, y, d] = on(t, v), c = Math.cos(d), s = Math.sin(d), q = (u, w, z) => P(x + c * u - s * w, y + s * u + c * w, z);
    const slab = (u0, u1, w0, w1, z0, z1) => poly(hull([[u0, w0], [u0, -w0], [u1, w1], [u1, -w1]].flatMap(([a, b]) => [q(a, b, z0), q(a, b, z1)])));
    const wheel = (u, w, r) => poly(hull([w - 1.3, w + 1.3].flatMap((k) => Array.from({ length: 16 }, (_, i) => q(u + r * Math.cos(i * Math.PI / 8), k, r + r * Math.sin(i * Math.PI / 8))))));
    const near = Math.sign(c - s) || 1, e = m.el;
    e.rear.setAttribute("d", slab(-12, -9, 4.6, 4.6, 6, 8.5));
    e.w1.setAttribute("d", wheel(-7, -near * 4.8, 2.9)); e.w2.setAttribute("d", wheel(7, -near * 4.8, 2.6));
    e.w3.setAttribute("d", wheel(-7, near * 4.8, 2.9)); e.w4.setAttribute("d", wheel(7, near * 4.8, 2.6));
    e.nose.setAttribute("d", slab(11.5, 14, 5, 4.4, 0.6, 2));
    e.tub.setAttribute("d", slab(-9, 12.5, 2.2, 0.8, 1.2, 4)); e.pod.setAttribute("d", slab(-6, 2, 3.6, 3, 1, 4.2)); e.air.setAttribute("d", slab(-6, -1, 0.8, 1.3, 4, 7.5));
    const ahead = c + s > 0;
    const seq = ["w1", "w2", ...(ahead ? ["rear", "tub", "pod", "air", "nose"] : ["nose", "tub", "pod", "air", "rear"]), "w3", "w4"], key = seq.join();
    if (key !== m.seq) { m.seq = key; seq.forEach((k) => m.g.append(e[k])); }
    m.depth = x + y;
  }
  const pos = spring(REST), sp = spring(value);
  let last = "", order = "";
  function draw() {
    const key = pos.x.toFixed(4) + sp.x.toFixed(2);
    if (key === last) return;
    last = key;
    team.forEach((m, i) => drive(m, pos.x - i * sp.x / LINE.total, [0, 2, -2][i]));
    const now = [0, 1, 2].sort((a, b) => team[a].depth - team[b].depth);
    if (now.join() !== order) { order = now.join(); now.forEach((i) => cars.append(team[i].g)); }
    const t = ((pos.x % 1) + 1) % 1, n = Math.max(1, Math.floor(t * N));
    marks.setAttribute("d", [-3.6, -1.2, 1.2, 3.6].map((v) => open(Array.from({ length: n + 1 }, (_, i) => { const [x, y] = on(i / n * t, v); return P(x, y, 0); }))).join(""));
  }
  const B = register(stage, (dt) => { const a = stepS(pos, dt), b = stepS(sp, dt); draw(); return a || b; });
  bag.add(B.unregister);
  function go(t, over) {
    pos.t = t + Math.round(pos.t - t);
    read.textContent = over ? (t * KM).toFixed(1) + " km" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([px, py]) => {
      const [wx, wy] = unproj(C, px, py, 0);
      let best = 0, d = Infinity;
      LINE.pts.forEach(([x, y], i) => { const e = Math.hypot(x - wx, y - wy); if (e < d) { d = e; best = i / N; } });
      go(best, true);
    },
    leave: () => go(REST, false),
  }));
  bag.add(() => svg.replaceChildren());
  draw(); go(REST, false);
  return { set: (v) => { sp.t = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "racecircuit",
  means: "A race circuit: the cars run the winding lap to the pointer, laying tyre marks from the start line.",
  rules: [1, 4, 6, 8],
  range: [28, 36, 52],
  tour: [[152, 141], [228, 238], [301, 201], null],
  mount,
});

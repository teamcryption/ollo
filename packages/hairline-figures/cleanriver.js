/**
 * Clean river: a river bend between two grassy banks, and a skimmer boat with
 * two arms of floats spread from its bow. The boat drives to where the pointer
 * is along the river; every piece of litter the arms reach is pushed ahead and
 * gathered to the mouth. At rest the boat waits upstream with the litter
 * scattered in front, the far tyre bright. The slider is how wide the arms open.
 *
 * The pattern: a continuous position (spring); litter is moved by contact, so
 * what is gathered follows from where the boat is.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const LX = 136, LY = 108, HW = 22, WZ = -5, REST = 14;
const TAU = Math.PI * 2;
const ballAt = ([cx, cy], R) => ({
  sil: poly(Array.from({ length: 30 }, (_, i) => [cx + R * Math.cos(i / 30 * TAU), cy + R * Math.sin(i / 30 * TAU)])),
  crease: open(Array.from({ length: 9 }, (_, i) => { const a = -1.5 + i * 0.2; return [cx + 0.7 * R * Math.cos(a), cy + 0.7 * R * Math.sin(a)]; })),
});
const mid = (x) => 52 + 13 * Math.sin((x - 14) / 21);
// x, offset from mid-river, kind, kilograms
const LITTER = [[42, -11, "box", 14], [54, 9, "can", 8], [63, -5, "tyre", 22], [72, 13, "bottle", 6], [80, -13, "can", 8], [88, 2, "box", 16], [97, 12, "can", 8], [103, -9, "bottle", 6], [118, 3, "tyre", 24]];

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
  const bag = disposer(), S = 1.78;
  let open01 = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, 0, -12], [LX, LY, -12], [LX, 0, -12], [0, LY, -12], [12, 12, 34], [LX, 0, 0]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, LX, LY, 7, 1.2);
  put(solid(g), prism(P, front, br, bi, -12, WZ));
  const edge = (s) => Array.from({ length: 35 }, (_, i) => [i * LX / 34, mid(i * LX / 34) + s * HW]);
  const bank = (corners, e) => fillet(corners.concat(e), corners.map(() => 7).concat(e.map(() => 0)), 5);
  land(g, P, bank([[0, 0], [LX, 0]], edge(-1).reverse()), WZ, 0);
  const tree = (x, y, r, h) => {
    const [t, ti] = rings(x - 1.2, y - 1.2, x + 1.2, y + 1.2, 1.2, 0.5);
    put(solid(g), prism(P, front, t, ti, 0, h)); put(solid(g), ballAt(P(x, y, h + r * 0.7), r * S));
  };
  tree(13, 12, 10, 9); tree(34, 18, 8, 7); tree(96, 12, 8, 7); tree(118, 13, 9.5, 8);
  const flow = (v, a, b) => open(Array.from({ length: 12 }, (_, i) => { const x = a + (b - a) * i / 11; return P(x, mid(x) + v, WZ); }));
  mk("path", { class: "nf lo", d: flow(-15, 4, 30) + flow(5, 108, 133) + flow(15, 58, 84) + flow(-16, 92, 114) }, g);

  const water = mk("g", {}, g);
  const items = LITTER.map(([x, v, kind, kg]) => {
    const el = solid(water), extra = mk("path", { class: "nf lo" }, el.g);
    return { x, v, kind, kg, el, extra, far: false };
  });
  const floats = Array.from({ length: 16 }, (_, i) => { const el = mk("g", {}, water); return { side: i < 8 ? -1 : 1, q: (i % 8 + 1) / 8, el, p: mk("path", { class: "sil" }, el) }; });
  const boat = mk("g", {}, water), hullEl = solid(boat), cab = solid(boat), win = mk("path", { class: "nf lo" }, boat);

  // the near bank hides nothing of the water: it is the same low step
  land(g, P, bank([[LX, LY], [0, LY]], edge(1)), WZ, 0);
  const reed = (x, y, h) => {
    mk("path", { class: "nf", d: seg(P(x, y, 0), P(x, y, h)) }, g);
    const [r, i] = rings(x - 1, y - 1, x + 1, y + 1, 1, 0.4); put(solid(g), prism(P, front, r, i, h - 5, h));
  };
  [[18, 13], [23, 17], [28, 12], [32, 16]].forEach(([x, h]) => reed(x, mid(x) + HW + 4, h));
  put(solid(g), ballAt(P(66, 99, 4), 7 * S)); put(solid(g), ballAt(P(77, 101, 3), 5.5 * S));

  const bx = spring(REST);
  let last = "", over = false;
  const spread = () => 10 + 9 * open01;
  const arm = (b, v) => b + 21 + 25 * Math.pow(clamp((Math.abs(v) - 2) / spread(), 0, 1.3), 1.5);

  function shape(it, x, y) {
    if (it.kind === "box") { const [r, i] = rings(x - 4, y - 4, x + 4, y + 4, 1, 1); put(it.el, prism(P, front, r, i, WZ, WZ + 6)); return; }
    if (it.kind === "tyre") {
      const r = circ(5.6, 28).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), h = circ(2.6, 20).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
      put(it.el, prism(P, front, r, h, WZ, WZ + 3.4)); it.extra.setAttribute("d", poly(ringAt(P, h, WZ + 3.4))); return;
    }
    const R = 2.6, r = circ(R, 18).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), i = circ(R - 0.8, 18).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
    put(it.el, prism(P, front, r, i, WZ, WZ + 7));
    if (it.kind === "bottle") { const n = circ(0.9, 10).map((q) => ({ ...q, u: q.u + x, v: q.v + y })); it.extra.setAttribute("d", poly(hull(ringAt(P, n, WZ + 7).concat(ringAt(P, n, WZ + 11))))); }
  }

  function draw() {
    const b = bx.x, key = b.toFixed(2) + "," + open01;
    if (key === last) return;
    last = key;
    const order = [];
    for (const it of items) {
      const push0 = Math.max(0, arm(b, it.v) + 4 - it.x), v = it.v * (0.3 + 0.7 * Math.exp(-push0 / 22));
      const x = Math.max(it.x, arm(b, v) + 4 + (push0 > 0 ? (it.kg % 5) * 1.6 : 0)), y = mid(x) + v;
      shape(it, x, y); order.push([x + y, it.el.g]);
    }
    for (const f of floats) {
      const v = f.side * (2 + spread() * f.q), x = arm(b, v), y = mid(x) + v, c = circ(2.3, 16).map((q) => ({ u: q.u + x, v: q.v + y }));
      f.p.setAttribute("d", poly(hull(ringAt(P, c, WZ).concat(ringAt(P, c, WZ + 3)))));
      order.push([x + y, f.el]);
    }
    const y0 = mid(b + 4), a = Math.atan2(mid(b + 18) - mid(b - 8), 26), W = ([u, v]) => ({ u: b + 4 + u * Math.cos(a) - v * Math.sin(a), v: y0 + u * Math.sin(a) + v * Math.cos(a) });
    const deck = (k) => fillet([[-14, -7], [7, -7], [17, -2.5], [17, 2.5], [7, 7], [-14, 7]].map(([u, v]) => [u * k, v * k]), [3, 5, 2, 2, 5, 3], 4).map(W);
    hullEl.sil.setAttribute("d", poly(hull(ringAt(P, deck(0.86), WZ).concat(ringAt(P, deck(1), 3)))));
    hullEl.cr.setAttribute("d", poly(ringAt(P, deck(0.88), 3)));
    const box = (k) => fillet([[-10, -4.5], [3, -4.5], [3, 4.5], [-10, 4.5]].map(([u, v]) => [(u + 3.5) * k - 3.5, v * k]), [1.4, 1.4, 1.4, 1.4], 4).map(W);
    cab.sil.setAttribute("d", poly(hull(ringAt(P, box(1), 3).concat(ringAt(P, box(1), 14)))));
    cab.cr.setAttribute("d", poly(ringAt(P, box(0.82), 14)));
    const q = (u, v, z) => { const w = W([u, v]); return P(w.u, w.v, z); };
    win.setAttribute("d", poly([q(-8, 4.5, 11.5), q(-4.5, 4.5, 11.5), q(-4.5, 4.5, 7.5), q(-8, 4.5, 7.5)]) + poly([q(-2.5, 4.5, 11.5), q(1.5, 4.5, 11.5), q(1.5, 4.5, 7.5), q(-2.5, 4.5, 7.5)]) + poly([q(3, 3, 11.5), q(3, -3, 11.5), q(3, -3, 7.5), q(3, 3, 7.5)]));
    order.push([b + 10 + y0, boat]);
    order.sort((p, r) => p[0] - r[0]).forEach(([, el]) => water.appendChild(el));
  }

  const B = register(stage, (dt) => { const m = stepS(bx, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim(p) {
    over = false;
    if (p) { const [x, y] = unproj(C, p[0], p[1], WZ); over = x > -8 && x < LX + 8 && y > -8 && y < LY + 8; if (over) bx.t = clamp(x - 22, 12, 80); }
    if (!over) bx.t = REST;
    for (const it of items) it.el.sil.classList.toggle("hi", !over && it.x === 118);
    for (const f of floats) f.p.classList.toggle("hi", over);
    const kg = items.reduce((s, it) => s + (arm(bx.t, it.v) + 4 > it.x ? it.kg : 0), 0);
    read.textContent = over ? kg + " kg" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { open01 = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "cleanriver",
  means: "A skimmer boat on a river bend: it drives to the pointer and its two arms of floats gather the litter ahead of it.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.8, 1],
  tour: [[200, 182], [238, 205], [150, 145], null],
  mount,
});

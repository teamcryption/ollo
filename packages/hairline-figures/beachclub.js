/**
 * Beach bar: a round bar on a sandy islet under a shaggy thatched roof in
 * three tiers, with stools round the counter, bottles on the centre post,
 * surfboards stuck in the sand and a lounger by the water. Coconut lamps hang
 * from the eave. The pointer picks a lamp: it drops on its cord, the lamps
 * beside it drop less, staggered from it, and the thatch rises to let the
 * light out. At rest one lamp hangs low, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row, picked by resting screen x.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, FAV = 3, EZ = 48, LIFT = 14, DROP = 27, CR = 5;
const REST = [5, 9, 6, 20, 7], FALL = [DROP, 17, 9, 5, 3];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  const rim = [0, 45, 90, 135, 180, 225, 270, 315].map((a) => [68 * Math.cos(rad(a)), 68 * Math.sin(rad(a)), -4]);
  fit(C, [...rim, [0, 0, 104 + LIFT]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  let to = g;
  const two = (a, i, z0, z1) => { const s = solid(to); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => two(...rings(x0, y0, x1, y1, r, b), z0, z1);
  const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cyl = (x, y, r, z0, z1, b = 0.9, n = 28) => two(disc(x, y, r, n), disc(x, y, Math.max(r - b, 0.2), n), z0, z1);
  const face = (pts, cls = "", r = 1) => mk("path", { class: cls, d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => r), 3)) }, to);
  const line = (pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((p) => P(...p))) }, to);

  const pol = (a, r, z) => [r * Math.cos(rad(a)), r * Math.sin(rad(a)), z];
  const arc = (a, b, r, z, n = 40) => Array.from({ length: n + 1 }, (_, i) => pol(a + (b - a) * i / n, r, z));
  const path = (pts, cls) => mk("path", { class: cls, d: poly(pts.map((p) => P(...p))) }, to);

  // the islet, with two ripples on the sand at the water's side
  cyl(0, 0, 68, -4, 0, 2, 90);
  line(Array.from({ length: 24 }, (_, i) => pol(38 + i * 3, 59 + 1.4 * Math.sin(i * 0.9), 0)));
  line(Array.from({ length: 16 }, (_, i) => pol(52 + i * 3.2, 54.5 + 1.2 * Math.sin(i * 0.9), 0)));

  // the deck and the round bar
  cyl(0, 0, 47, 0, 2.4, 1.6, 80);
  cyl(0, 0, 26, 2.4, 20, 0.9, 64);
  for (let a = -42; a < 135; a += 8) line([pol(a, 26, 3), pol(a, 26, 19)]);
  cyl(0, 0, 30, 20, 22.6, 1, 72);
  path(arc(0, 360, 22, 22.6, 72), "");
  // the centre post with its bottle shelf, kept behind the near side of the counter
  cyl(0, 0, 8, 14, 30, 1, 36);
  for (let a = -35; a < 130; a += 25) { const [x, y] = pol(a, 5.6, 0); cyl(x, y, 1.1, 30, 35, 0.4, 10); cyl(x, y, 0.5, 35, 37.4, 0.2, 8); }
  cyl(0, 0, 2.2, 30, EZ + LIFT, 0.8, 18);
  path(arc(-45, 135, 22, 22.6).concat(arc(135, -45, 29, 22.6)), "fo");
  line(arc(-45, 135, 22, 22.6), "nf");
  const posts = [-48, -3, 45, 93, 138];
  for (const a of posts) { const [x, y] = pol(a, 26, 0); cyl(x, y, 1.2, 22.6, EZ + LIFT, 0.5, 12); }
  for (const a of [5, 33, 85, 57, 111]) { const [x, y] = pol(a, 25.6, 0); cyl(x, y, 1.3, 22.6, 26.6, 0.5, 12); }

  // stools round the near side
  for (const a of [-40, 130, -13, 103, 14, 76, 45]) {
    const [x, y] = pol(a, 38, 0);
    cyl(x, y, 3.4, 2.4, 3.4, 0.9, 20); cyl(x, y, 0.9, 3.4, 13, 0.3, 10); cyl(x, y, 4.4, 13, 15.6, 1, 24);
  }
  // surfboards standing in the sand, the far ones first
  for (const [x, y, h, w] of [[50, -35, 47, 6.6], [54, -19, 53, 7], [57, -3, 44, 6.6]]) {
    const side = (o) => Array.from({ length: 25 }, (_, i) => { const t = i / 24, s = w * Math.pow(Math.sin(Math.PI * (0.09 + 0.91 * t)), 0.62); return [t, s, o]; });
    const pt = ([t, s, o], m) => P(x + m * s * 0.8 + o, y + m * s * 0.8 * 0.2 - m * s * 0.75 + o, h * t);
    const ring = side(0).map((q) => pt(q, 1)).concat(side(0).reverse().map((q) => pt(q, -1)));
    mk("path", { class: "sil", d: poly(ring) }, g);
    mk("path", { class: "nf lo", d: seg(P(x, y, 2), P(x, y, h - 2)) }, g);
    mk("path", { class: "nf lo", d: [0.62, 0.7].map((t) => { const s = side(0)[Math.round(t * 24)]; return seg(pt(s, 1), pt(s, -1)); }).join("") }, g);
  }
  // a lounger at the water's side
  const [x0, i0] = rings(-30, 43, -8, 54, 1.4, 0.9);
  for (const x of [-27, -11]) box(x, 44, x + 1.6, 53, 0, 4, 0.5, 0.3);
  two(x0, i0, 4, 6.4);
  mk("path", { class: "sil", d: poly(hull([[-30, 6.4], [-40, 17], [-41.6, 16], [-32, 5]].flatMap(([u, z]) => [P(u, 43, z), P(u, 54, z)]))) }, g);
  line([[-30.6, 52.8, 7], [-39.8, 52.8, 16.4]]);

  // coconut lamps on the near eave
  const lamps = Array.from({ length: N }, (_, k) => {
    const a = 45 + (2 - k) * 35, [x, y] = pol(a, 43, 0);
    return { k, x, y, cord: mk("path", { class: "nf" }, g), el: mk("path", { class: "sil" }, g), cut: mk("path", { class: "nf lo" }, g), c: P(x, y, EZ - 12), t: tween(REST[k]), last: "" };
  });

  // the thatch: three shaggy skirts, the lowest first
  const roof = to = mk("g", {}, g);
  const skirt = (r0, z0, r1, z1) => {
    const n = Math.round(r0 * 1.5) * 2, low = Array.from({ length: n }, (_, i) => pol(-45 + i * 180 / (n - 1), r0 - (i % 2 ? 1.4 : 0), z0 - (i % 2 ? 0 : 2.4)));
    const h = hull(ringAt(P, disc(0, 0, r0, 80), z0).concat(ringAt(P, disc(0, 0, r1, 40), z1)));
    mk("path", { class: "sil", d: poly(h) }, roof);
    mk("path", { d: poly(low.concat(arc(135, -45, r0 * 0.985, z0 + 3)).map((p) => P(...p))), class: "fo" }, roof);
    mk("path", { d: open(low.map((p) => P(...p))), class: "nf" }, roof);
    const m = Math.round(r0 * 0.5);
    for (let i = 0; i < m; i++) { const a = -38 + i * 166 / (m - 1), f = i % 2 ? [0.1, 0.45] : [0.25, 0.75]; line(f.map((t) => pol(a, r0 + (r1 - r0) * t, z0 + (z1 - z0) * t))); }
  };
  skirt(46, EZ, 22, 72); skirt(31, 66, 12, 87); skirt(17, 83, 3, 101);
  cyl(0, 0, 3.6, 99, 102.5, 0.9, 24);

  function draw(l, drop, up) {
    const key = drop.toFixed(3) + up.toFixed(3);
    if (key === l.last) return;
    l.last = key;
    const z = EZ - 3 - drop, [cx, cy] = P(l.x, l.y, z - CR), R = CR * 2.05;
    l.cord.setAttribute("d", seg(P(l.x, l.y, EZ + up), P(l.x, l.y, z)));
    l.el.setAttribute("d", poly(circ(R, 40).map((q) => [cx + q.u, cy + q.v * 0.94])));
    const zig = Array.from({ length: 13 }, (_, i) => [cx - R + i * R / 6, cy + 2.2 * Math.sin(i * Math.PI / 12) + (i % 2 ? -1.4 : 1.2)]);
    l.cut.setAttribute("d", open(zig) + [-0.45, 0, 0.45].map((t) => seg([cx + t * R, cy - R * 0.55], [cx + t * R * 1.1, cy - R * 0.3])).join(""));
  }
  const up = tween(0), uz = P(0, 0, 1)[1] - P(0, 0, 0)[1];
  const B = register(stage, (_dt, now) => {
    const u = tval(up, now);
    let m = !tdone(up, now);
    roof.setAttribute("transform", `translate(0 ${(uz * u).toFixed(2)})`);
    for (const l of lamps) { draw(l, tval(l.t, now), u); if (!tdone(l.t, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  let act = -2;
  function pick(a) {
    if (a === act) return;
    const now = performance.now(), from = a < 0 ? Math.max(act, 0) : a;
    act = a;
    tset(up, a < 0 ? 0 : LIFT, now, 0);
    for (const l of lamps) {
      const d = Math.abs(l.k - from);
      tset(l.t, a < 0 ? REST[l.k] : FALL[d], now, d * stag);
      l.el.classList.toggle("hi", l.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : DROP * 3 + " cm";
    B.wake();
  }
  pick(-1);
  bag.add(pointer(stage, {
    move: ([sx]) => pick(lamps.reduce((m, l) => (Math.abs(l.c[0] - sx) < Math.abs(m.c[0] - sx) ? l : m)).k),
    leave: () => pick(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "beachclub",
  means: "A round thatched beach bar: the coconut lamp under the pointer drops on its cord, its neighbours less, and the thatch rises.",
  rules: [1, 2, 3, 5],
  range: [0, 50, 100],
  tour: [[113, 166], [200, 210], [287, 166], null],
  mount,
});

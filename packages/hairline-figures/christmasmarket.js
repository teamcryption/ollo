/**
 * Christmas market: four gabled wooden huts along two sides of a square, with
 * a tall tiered tree in the middle and strings of bulbs running to it. The hut
 * nearest the pointer swings its shutter up over the counter, and the others
 * follow less with distance. At rest one hut is open, bright, and the rest
 * stand ajar. The slider is how far a shutter opens.
 *
 * The pattern: a discrete pick, staggered out from the pointer; the hit is on
 * the huts' fixed places.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rings, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, rad, register, solid,
} = HL;

const L = 142, S = 1.54, HW = 38, HD = 28, WALL = 30, RIDGE = 47, SILL = 12, HINGE = 29;
const T = [92, 92], REST = [16, 26, 14, 100];
// each hut: where it starts along its side, and which side it stands on
const HUTS = [{ o: 98, side: 0 }, { o: 53, side: 0 }, { o: 53, side: 1 }, { o: 98, side: 1 }];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, 0, -5], [L, 0, -5], [0, L, -5], [L, L, -5], [T[0], T[1], 128]], 200, 163);
  const P = proj(C), front = facing(C);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.5) => { const s = solid(to), [a, b] = rings(x0, y0, x1, y1, r, 1); put(s, prism(P, front, a, b, z0, z1)); return s; };
  const drum = (to, x, y, R, z0, z1) => { const s = solid(to), at = (q) => ({ ...q, u: q.u + x, v: q.v + y }); put(s, prism(P, front, circ(R, 40).map(at), R > 3 ? circ(R - 1, 40).map(at) : null, z0, z1)); return s; };
  const g = mk("g", {}, svg);
  box(g, 0, 0, L, L, -5, 0, 8);

  const huts = HUTS.map(({ o, side }, i) => {
    const h = mk("g", {}, g), Q = (u, v, z) => side ? P(o + u, 6 + v, z) : P(6 + v, o + u, z);
    const face = (pts, r, cls = "") => mk("path", { class: cls, d: poly(fillet(pts.map((p) => Q(...p)), pts.map(() => r))) }, h);
    const line = (pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((p) => Q(...p))) }, h);
    face([[HW, 0, 0], [HW, HD, 0], [HW, HD, WALL], [HW, 0, WALL]], 1);
    for (const z of [10, 20]) line([[HW, 1, z], [HW, HD - 1, z]]);
    face([[0, HD, 0], [HW, HD, 0], [HW, HD, WALL], [HW / 2, HD, RIDGE], [0, HD, WALL]], 1);
    for (const u of [8, 15, 23, 30]) line([[u, HD, 1], [u, HD, SILL - 3]]);
    face([[4, HD, SILL], [HW - 4, HD, SILL], [HW - 4, HD, HINGE], [4, HD, HINGE]], 1);
    // goods on the shelf inside
    for (const u of [10, 19, 28]) mk("path", { class: "", d: poly(circ(3.4, 20).map((q) => Q(u + q.u, HD, SILL + 5 + q.v))) }, h);
    // the counter
    mk("path", { class: "sil", d: poly(hull([[2, HD, 9], [HW - 2, HD, 9], [2, HD + 6, 9], [HW - 2, HD + 6, 9], [2, HD, 12], [HW - 2, HD, 12], [2, HD + 6, 12], [HW - 2, HD + 6, 12]].map((p) => Q(...p)))) }, h);
    // the roof: two snowy slopes past the gable, then a round window under the ridge
    mk("path", { class: "", d: poly(circ(3, 20).map((q) => Q(HW / 2 + q.u, HD, 37 + q.v))) }, h);
    for (const k of [0, 1]) {
      const e = k ? HW + 4 : -4, m = HW / 2, z = WALL - 3.4, pts = [];
      for (const v of [-3, HD + 5]) for (const d of [0, 3.6]) pts.push(Q(e, v, z + d), Q(m, v, RIDGE + d));
      mk("path", { class: "sil", d: poly(fillet(hull(pts), hull(pts).map(() => 1.2))) }, h);
      if (k) {
        const snow = Array.from({ length: 29 }, (_, j) => { const v = -2 + j * (HD + 6) / 28, t = 0.68 + 0.1 * Math.abs(Math.sin(j * Math.PI / 7)); return [m + (e - m) * t, v, RIDGE + 3.6 + (z - RIDGE) * t]; });
        line(snow);
      }
    }
    const flap = mk("path", { class: "sil" }, h), slat = mk("path", { class: "nf lo" }, h);
    return { el: h, Q, flap, slat, tw: tween(REST[i]), last: NaN, sx: Q(HW / 2, HD, 20)[0] };
  });

  huts[0].el.before(huts[1].el); // on the left side the outer hut is the nearer one

  // strings of bulbs from the tree's shoulder to each hut's ridge
  const tips = huts.map((h) => h.Q(HW / 2, HD + 5, RIDGE + 3));
  const strings = tips.map((b) => {
    const a = P(T[0], T[1], 92), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 16 * 4 * t * (1 - t)];
    mk("path", { class: "nf lo", d: open(Array.from({ length: 25 }, (_, i) => at(i / 24))) }, g);
    return [0.45, 0.6, 0.75, 0.9].map((t) => { const d = flatDot(g, C, 1.7, "dot off"); place(d, at(t)); return d; });
  });

  // the tree: trunk in a tub, four skirts, and a ball on top
  drum(g, T[0], T[1], 11, 0, 8);
  drum(g, T[0], T[1], 4, 8, 18);
  [[27, 15, 52], [22.5, 38, 74], [17.5, 60, 96], [12, 82, 118]].forEach(([R, z0, z1], k) => {
    const skirt = Array.from({ length: 61 }, (_, j) => { const a = rad(138 - j * 3.1); return P(T[0] + R * Math.cos(a), T[1] + R * Math.sin(a), z0 + 3.4 * Math.abs(Math.sin(j * Math.PI / 10))); });
    mk("path", { class: "sil", d: poly([P(T[0], T[1], z1), ...skirt]) }, g);
    for (const j of k % 2 ? [20, 45, 70] : [5, 32, 58, 85]) { const a = rad(j), r = R * 0.74; place(flatDot(g, C, 2, "dot m"), P(T[0] + r * Math.cos(a), T[1] + r * Math.sin(a), z0 + (z1 - z0) * 0.26)); }
  });
  const [cx, cy] = P(T[0], T[1], 121), star = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 4.6 : 10; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
  mk("path", { class: "sil", d: poly(fillet(star, star.map(() => 1))) }, g);
  // presents by the tub
  box(g, 114, 76, 126, 88, 0, 10); box(g, 78, 116, 92, 128, 0, 8);

  let now = 0, over = null;
  function draw() {
    for (const h of huts) {
      const a = tval(h.tw, now);
      if (a === h.last) continue;
      h.last = a;
      const s = Math.sin(rad(a)), c = Math.cos(rad(a)), len = 18, at = (u, t) => h.Q(u, HD + 0.6 + t * len * s, HINGE - t * len * c);
      h.flap.setAttribute("d", poly(fillet([at(3, 0), at(HW - 3, 0), at(HW - 3, 1), at(3, 1)], [1, 1, 1, 1])));
      h.slat.setAttribute("d", [0.33, 0.67].map((t) => open([at(5, t), at(HW - 5, t)])).join(""));
    }
  }
  const B = register(stage, (_, t) => { now = t; draw(); return huts.some((h) => !tdone(h.tw, now)); });
  bag.add(B.unregister);
  function aim() {
    const on = over ?? 3;
    huts.forEach((h, i) => {
      const d = Math.abs(i - on), to = over === null ? REST[i] / 100 * most : d ? (92 - d * 14) / 100 * most : most;
      tset(h.tw, to, performance.now(), over === null ? 0 : d * 50);
      h.flap.classList.toggle("hi", i === on);
      strings[i].forEach((dot) => dot.setAttribute("class", i === on ? "dot m" : "dot off"));
    });
    read.textContent = over === null ? "rest" : Math.round(most) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { over = huts.reduce((b, h, i) => Math.abs(h.sx - p[0]) < Math.abs(huts[b].sx - p[0]) ? i : b, 0); aim(); },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  aim();
  return { set: (v) => { most = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "christmasmarket",
  means: "A Christmas market: the hut nearest the pointer swings its shutter up over the counter, and the others follow in turn.",
  rules: [2, 4, 5, 8],
  range: [60, 96, 112],
  tour: [[100, 170], [150, 150], [290, 170], null],
  mount,
});

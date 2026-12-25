/**
 * Packing a suitcase: a case lying open, its strapped lid standing behind,
 * packed with folded shirts, a washbag, a sunhat, rolled towels, shoes and a
 * camera. The pointer picks a thing: it comes up out of the case, the things
 * round it stir, and it settles back when the pointer moves on. At rest all
 * six are packed, the sunhat bright. The slider is the stagger.
 *
 * The pattern: a few different things on a grid; the hit unprojects onto the
 * plane of their resting tops.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, run, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CX = 108, CY = 60, CH = 20, LZ = 70, F = 7, LIFT = 30, FAV = 2, TOP = 23;
const NAMES = ["shirts", "washbag", "sunhat", "towels", "shoes", "camera"];
const MID = [[22, 18], [56, 18], [87, 18], [22, 43], [56, 43], [87, 43]], REST = [1, 0, 3, 0, 2, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.8);
  fit(C, [[0, CY, 0], [0, -11, LZ], [CX, 0, 0], [CX, CY + 5, 0], [CX, -11, LZ]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(p), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s.sil; };
  const disc = (x, y, r, n) => circ(r, n || 40).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const up = (pts, r) => fillet(pts, pts.map(() => r), 6);
  const line = (p, d) => mk("path", { class: "nf lo", d }, p);

  // the lid, standing at the back: its shell, its lining, crossed straps
  const lid = up([[0, CH - 2], [CX, CH - 2], [CX, LZ], [0, LZ]], 9), lining = up([[4, CH + 1], [CX - 4, CH + 1], [CX - 4, LZ - 4], [4, LZ - 4]], 6);
  mk("path", { class: "sil", d: poly(hull(lid.flatMap(([x, z]) => [P(x, 0, z), P(x, -11, z)]))) }, g);
  mk("path", { class: "nf", d: poly(lid.map(([x, z]) => P(x, 0, z))) }, g);
  line(g, poly(lining.map(([x, z]) => P(x, 0, z))));
  for (const [a, b] of [[14, 80], [CX - 14, CX - 80]]) line(g, [-2.5, 2.5].map((o) => seg(P(a + o, 0, LZ - 4), P(b + o, 0, CH + 2))).join(""));
  mk("path", { d: poly(up([[49, 39], [59, 39], [59, 48], [49, 48]], 2).map(([x, z]) => P(x, 0, z))) }, g);

  // the case: its shell and opening first, its near walls after the things
  const shell = rrect(0, 0, CX, CY, 9, 8), mouth = rrect(3.5, 3.5, CX - 3.5, CY - 3.5, 6.5, 8);
  mk("path", { class: "sil", d: poly(hull(ringAt(P, shell, CH).concat(ringAt(P, shell, 0)))) }, g);
  line(g, poly(ringAt(P, mouth, CH)) + open(ringAt(P, run(rrect(5, 5, CX - 5, CY - 5, 6, 8), (q) => !front(q)), 8)));

  const things = NAMES.map((name, k) => ({ k, g: mk("g", {}, g), hot: [], z: tween(REST[k]), last: NaN }));
  const [shirts, wash, hat, towels, shoes, cam] = things;
  const solidIn = (t, ...a) => t.hot.push(box(t.g, ...a));
  const shape = (t, pts) => t.hot.push(mk("path", { class: "sil", d: poly(hull(pts)) }, t.g));
  // two folded shirts, the top one with a collar and a placket
  solidIn(shirts, 7, 6, 37, 30, F, F + 7, 3, 1.2);
  solidIn(shirts, 8, 6.5, 36, 29.5, F + 7, F + 14, 3, 1.2);
  mk("path", { d: poly([[8.5, 12], [15, 10], [18, 18], [15, 26], [8.5, 24], [11, 18]].map(([x, y]) => P(x, y, F + 14))) }, shirts.g);
  line(shirts.g, seg(P(18, 18, F + 14), P(35, 18, F + 14)));
  // the washbag: a pouch narrowing to a zip, with a pull
  shape(wash, ringAt(P, rrect(43, 8, 70, 28, 5, 6), F).concat(ringAt(P, rrect(42.5, 7.5, 70.5, 28.5, 5, 6), F + 8), ringAt(P, rrect(44, 15.5, 69, 20.5, 2.4, 6), F + 20)));
  line(wash.g, seg(P(45, 18, F + 20), P(68, 18, F + 20)) + open([P(46, 28, F + 11), P(57, 28, F + 9), P(68, 28, F + 11)]));
  mk("path", { d: poly(up([[65, 21], [69, 21], [69, 27], [65, 27]], 1.2).map(([x, y]) => P(x, y, F + 18))) }, wash.g);
  // the sunhat: a wide brim, a ribbon, a crown
  shape(hat, ringAt(P, disc(87, 18, 14.5), F + 11).concat(ringAt(P, disc(87, 18, 14.5), F + 12.4)));
  shape(hat, ringAt(P, disc(87, 18, 8), F + 12.4).concat(ringAt(P, disc(87, 18, 7.4), F + 19), ringAt(P, disc(87, 18, 5), F + 21.5)));
  line(hat.g, open(ringAt(P, run(disc(87, 18, 8), front), F + 15)));
  // two rolled towels, their coils on the end
  for (const y of [37, 49]) {
    const ring = (r, x) => circ(r, 28).map((q) => P(x, y + q.u, F + 8 + q.v));
    shape(towels, ring(5.8, 8).concat(ring(5.8, 37)));
    line(towels.g, poly(ring(4.8, 37)) + poly(ring(2.4, 37)));
  }
  // a pair of shoes, heel to the left, the opening on top
  for (const y of [33.5, 44]) {
    const ring = (x0, x1, i, z, r) => ringAt(P, rrect(x0, y + i, x1, y + 9 - i, r, 6), F + z);
    shape(shoes, ring(41.5, 73, 0, 0, 4.4).concat(ring(41.5, 73, 0, 2.6, 4.4)));
    shape(shoes, ring(42.5, 58, 0.8, 2.6, 3.4).concat(ring(42.5, 54.5, 1, 17, 3.2)));
    shape(shoes, ring(52, 72, 0.8, 2.6, 3.7).concat(ring(52, 70, 1.4, 6.5, 3), ring(52, 59, 1.8, 12, 2.4)));
    mk("path", { d: poly(ring(44, 53, 2.2, 17, 2.2)) }, shoes.g);
    line(shoes.g, [[60, 11.2], [62.6, 9.8], [65.2, 8.4]].map(([x, z]) => seg(P(x, y + 2.4, F + z), P(x, y + 6.6, F + z))).join(""));
  }
  // the camera on its back, lens up
  solidIn(cam, 75, 34, 101, 53, F, F + 11, 3.4, 1.2);
  for (const [r, z0, z1] of [[7.6, F + 11, F + 15], [6, F + 15, F + 19]]) shape(cam, ringAt(P, disc(86, 43.5, r), z0).concat(ringAt(P, disc(86, 43.5, r), z1)));
  line(cam.g, poly(ringAt(P, disc(86, 43.5, 4.2), F + 19)) + poly(ringAt(P, disc(97, 38.5, 1.8, 16), F + 11)));

  // the near walls, hiding what is packed below the rim, with latches and a handle
  const near = run(shell, front), lip = ringAt(P, run(mouth, front), CH), low = ringAt(P, near, 0);
  mk("path", { class: "fo", d: poly(lip.concat(low.slice().reverse())) }, g);
  mk("path", { class: "nf sil", d: open([P(near[0].u, near[0].v, CH), ...low, P(near[near.length - 1].u, near[near.length - 1].v, CH)]) }, g);
  mk("path", { class: "nf", d: open(lip) }, g);
  line(g, open(ringAt(P, near, CH - 3)));
  for (const x of [20, 80]) mk("path", { d: poly(up([[x, 9], [x + 8, 9], [x + 8, CH], [x, CH]], 1.6).map(([u, z]) => P(u, CY, z))) }, g);
  box(g, 40, CY + 1, 68, CY + 5, 8, 12, 1.8, 0.8);

  const o = P(0, 0, 0), u = P(0, 0, 1), dy = u[1] - o[1];
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const t of things) {
      const z = tval(t.z, now);
      if (z !== t.last) { t.last = z; t.g.setAttribute("transform", "translate(0 " + (z * dy).toFixed(2) + ")"); }
      if (!tdone(t.z, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  const far = (k, [x, y]) => Math.hypot(MID[k][0] - x, (MID[k][1] - y) * 1.2);
  function hit([sx, sy]) {
    const q = unproj(C, sx, sy, TOP);
    let best = -1, bd = 24;
    MID.forEach((_, k) => { const d = far(k, q); if (d < bd) { bd = d; best = k; } });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const t of things) {
      const d = a < 0 ? 0 : far(t.k, MID[a]) / 32;
      tset(t.z, a < 0 ? REST[t.k] : d === 0 ? LIFT : d < 1.2 ? 8 : 2, now, from < 0 ? 0 : (far(t.k, MID[from]) / 32) * stag);
      for (const h of t.hot) h.classList.toggle("hi", t.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : NAMES[a];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "packinglist",
  means: "An open suitcase, packed: the thing under the pointer comes up out of the case, its neighbours stir, and it settles back after.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[168, 159], [179, 196], [218, 216], null],
  mount,
});

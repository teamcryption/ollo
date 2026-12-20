/**
 * Expenses: a pile of receipts on a belt, a scanner arch over its middle, a
 * tray past it and coins stacked along the front. The pointer along the belt
 * says how many receipts have gone through: they slide off the pile, under
 * the arch and into the tray one after another, and the coins stack up as
 * they land. The receipt under the arch is bright. At rest two are through.
 * The slider is the stagger.
 *
 * The pattern: a count along a line; the hit is on the belt's plane, by x.
 */
const {
  Cam, circ, clamp, fit, facing, open, poly, prism, proj, rings, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, REST = 2, PX = -54, TX = 53, HL2 = 19, HW = 13, BZ = 7, GAP = 2.6;
const COINS = [[-38, 0.6], [-14, 1.4], [10, 1], [34, 1.8]], TURN = [3, -2, 1.5, -3, 2, -1];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-82, -27, -5], [82, 48, -5], [-82, 48, -5], [82, -27, -5], [-9, -24, 46], [-PX - 120, -10, 30]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const s = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  block(-82, -27, 82, 48, -5, 0, 8, 1.6);
  block(-78, -17, 28, 17, 0, BZ, 4, 1.2); // the belt
  let ribs = "";
  for (let x = -70; x < 26; x += 8) ribs += seg(P(x, 17, 1.6), P(x, 17, BZ - 1.6));
  mk("path", { class: "nf lo", d: ribs }, g);
  // the tray: floor and its two far walls now, its two near walls after the receipts
  block(31, -20, 77, 20, 0, 3, 3, 1);
  block(31, -20, 77, -17, 3, 13, 1, 0.6);
  block(31, -20, 34, 20, 3, 7, 1, 0.6);
  block(-9, -25, 9, -18, 0, 46, 2.4, 1.1); // the arch's far leg
  const papers = mk("g", {}, g);
  block(31, 17, 77, 20, 3, 13, 1, 0.6);
  block(74, -20, 77, 20, 3, 13, 1, 0.6);
  // the near leg, the head over the belt and its glass strip
  block(-9, 18, 9, 25, 0, 34, 2.4, 1.1);
  block(-11, -27, 11, 27, 33, 46, 4, 1.4);
  mk("path", { class: "nf lo", d: poly([P(-5, 27, 37), P(5, 27, 37), P(5, 27, 41.5), P(-5, 27, 41.5)]) + seg(P(11, -19, 36.5), P(11, 19, 36.5)) }, g);

  // a receipt: a strip with toothed ends, its tail curled up, and printed lines
  const slips = Array.from({ length: N }, (_, i) => {
    const grp = mk("g", {}, papers);
    return { i, grp, sil: mk("path", { class: "sil" }, grp), ink: mk("path", { class: "nf lo" }, grp), x: tween(PX), z: tween(0), key: "" };
  });
  function draw(s, x, z) {
    const key = x.toFixed(2) + "," + z.toFixed(2);
    if (key === s.key) return false;
    s.key = key;
    const a = (TURN[s.i] * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
    const Q = (u, v) => P(x + u * ca - v * sa, u * sa + v * ca, z + 7 * Math.max(0, (-u - 7) / 12) ** 2);
    const us = Array.from({ length: 13 }, (_, k) => -HL2 + (k * HL2) / 6), p = [];
    us.forEach((u) => p.push(Q(u, -HW)));
    for (let k = 1; k < 12; k++) p.push(Q(HL2 - (k % 2 ? 2.2 : 0), -HW + (k * 2 * HW) / 12));
    us.slice().reverse().forEach((u) => p.push(Q(u, HW)));
    for (let k = 11; k > 0; k--) p.push(Q(-HL2 + (k % 2 ? 2.2 : 0), -HW + (k * 2 * HW) / 12));
    s.sil.setAttribute("d", poly(p));
    s.ink.setAttribute("d", [-8, -3, 2].map((u) => seg(Q(u, 9), Q(u, -2)) + seg(Q(u, -6), Q(u, -9))).join("") + seg(Q(10, 9), Q(10, -9)) + seg(Q(13, 9), Q(13, -9)));
    return true;
  }
  // coin stacks along the front, far to near
  const ring = circ(8, 40), inner = circ(6.8, 40);
  const stacks = COINS.map(([x, k], j) => ({ x, k, j, s: solid(g), edge: null, h: tween(0), last: NaN }));
  stacks.forEach((c) => { c.edge = mk("path", { class: "nf lo" }, c.s.g); });
  function drawStack(c, h) {
    if (h === c.last) return;
    c.last = h;
    const Q = (u, v, z) => P(c.x + u, 35 + v, z);
    put(c.s, prism(Q, front, ring, inner, 0, h));
    let d = "";
    for (let z = 2.8; z < h - 0.6; z += 2.8) d += open(ring.filter((q) => front(q)).sort((a, b) => (a.u - a.v) - (b.u - b.v)).map((q) => Q(q.u, q.v, z)));
    c.edge.setAttribute("d", d);
  }

  const B = register(stage, (_dt, now) => {
    let m = false, moved = false;
    for (const s of slips) {
      moved = draw(s, tval(s.x, now), tval(s.z, now)) || moved;
      if (!tdone(s.x, now) || !tdone(s.z, now)) m = true;
    }
    if (moved) { const o = (s) => tval(s.x, now) * 4 + tval(s.z, now); slips.slice().sort((a, b) => o(a) - o(b)).forEach((s) => papers.append(s.grp)); }
    for (const c of stacks) { drawStack(c, tval(c.h, now)); if (!tdone(c.h, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  // slip 0 is the top of the pile and goes first; slip n is under the arch
  let act = -2, cur = REST;
  function setActive(a) {
    if (a === act) return;
    act = a;
    const now = performance.now(), n = a < 0 ? REST : a, was = cur;
    cur = n;
    slips.forEach((s) => {
      const wait = Math.abs(s.i - was) * stag, i = s.i;
      tset(s.x, i < n ? TX : i === n ? 8 : PX, now, wait);
      tset(s.z, i < n ? 3.6 + i * GAP : i === n ? BZ + 0.6 : BZ + 0.6 + (N - 1 - i) * GAP, now, wait);
      s.sil.classList.toggle("hi", i === n);
    });
    stacks.forEach((c) => tset(c.h, 2.8 * Math.round(1 + c.k * (n + 0.4)), now, c.j * stag));
    read.textContent = a < 0 ? "rest" : a + 1 + " / 6";
    B.wake();
  }
  setActive(-1);
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, BZ);
    return Math.abs(x) > 90 || y < -42 || y > 54 ? -1 : clamp(Math.floor((x + 78) / 26), 0, N - 1);
  }
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "expenseclaim",
  means: "Receipts on a belt: they slide under the scanner arch to the tray as far as the pointer says, and the coins stack up.",
  rules: [1, 2, 4, 5],
  range: [0, 45, 90],
  tour: [[305, 200], [125, 110], [215, 155], null],
  mount,
});

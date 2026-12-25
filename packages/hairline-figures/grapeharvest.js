/**
 * Grape harvest: two leafy vine rows hung with bunches, a row of picking
 * crates in front of them, a loaded trailer and a staved treading vat at the
 * end. The pointer walks the row: the crates up to it heap with grapes,
 * staggered from it, and the bunches above them are gone from the vine. At
 * rest the first crate is full and bright. The slider is the stagger.
 *
 * The pattern: a count along a row (riffle); the pick is the crate whose
 * middle is nearest the pointer's x on screen.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, STEP = 20, XC = 14, YC = 62, REST = 0, ZR = 11;
const HEAP = [[-5, -5, 0], [0, -5, 0], [5, -5, 0], [-5, 0, 0], [0, 0, 0], [5, 0, 0], [-5, 5, 0], [0, 5, 0], [5, 5, 0], [-2.5, -1, 3.6], [2.5, -1, 3.6], [0, 2.5, 3.8]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const SC = 1.95, C = Cam(45, 0.5, SC);
  fit(C, [[0, 0, -5], [146, 0, -5], [0, 84, -5], [146, 84, -5], [14, 12, 46]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5) => { const [o, i] = rings(x0, y0, x1, y1, r, 0.9), e = solid(g); put(e, prism(P, front, o, i, z0, z1)); return e; };
  const L = (list, cls = "nf lo") => mk("path", { class: cls, d: list.map(([a, b]) => seg(P(...a), P(...b))).join("") }, g);
  const ball = (x, y, z, r, par = g, cls = "") => { const p = P(x, y, z); return mk("path", { d: poly(Array.from({ length: 24 }, (_, j) => [p[0] + r * SC * Math.cos(j * Math.PI / 12), p[1] + r * SC * Math.sin(j * Math.PI / 12)])), class: cls }, par); };

  box(0, 0, 146, 84, -5, 0, 12);
  // the vines: posts and trunks, then a scalloped canopy, bunches hanging under it
  const bunches = [];
  function vine(y, live) {
    L([[[5, y, 0], [5, y, 34]], [[XC + N * STEP - 11, y, 0], [XC + N * STEP - 11, y, 34]]], "nf sil");
    for (let k = 0; k < N; k++) L([[[XC + k * STEP - 1, y, 0], [XC + k * STEP, y, 20]], [[XC + k * STEP + 1.5, y, 0], [XC + k * STEP + 1.5, y, 20]]], "nf");
    const pts = [];
    for (let k = 0; k < N; k++) {
      const c = P(XC + k * STEP, y, 24 + (k % 2) * 2);
      for (let j = 0; j < 60; j++) { const a = (j / 60) * Math.PI * 2, w = 1 + 0.07 * Math.cos(a * 8 + k); pts.push({ k, p: [c[0] + 22 * w * Math.cos(a), c[1] + 18 * w * Math.sin(a)] }); }
    }
    const blob = (k, f) => { const q = pts.filter((e) => e.k === k).map((e) => e.p), m = P(XC + k * STEP, y, 24 + (k % 2) * 2); return poly(q.map((e) => [m[0] + (e[0] - m[0]) * f, m[1] + (e[1] - m[1]) * f])); };
    for (let k = 0; k < N; k++) mk("path", { class: "sil", d: blob(k, 1) }, g);
    for (let k = 0; k < N; k++) mk("path", { class: "fo", d: blob(k, 0.955) }, g); // one hedge: only its outline is left
    for (let k = 0; k < N; k++) {
      const c = P(XC + k * STEP, y, 28);
      mk("path", { class: "nf lo", d: [[-9, 0], [1, -6], [8, 3]].map(([u, v]) => seg([c[0] + u - 4, c[1] + v + 2], [c[0] + u, c[1] + v - 2]) + seg([c[0] + u, c[1] + v - 2], [c[0] + u + 4, c[1] + v + 2])).join("") }, g);
      if (!live) continue;
      const b = mk("g", {}, g);
      for (const [u, v] of [[-2.2, 24], [2.2, 24], [-4.4, 27.5], [0, 27.5], [4.4, 27.5], [0, 20.5]]) ball(XC + k * STEP + u, y + 8, v - 7, 2.4, b);
      bunches.push(b);
    }
  }
  vine(12, false); vine(36, true);

  // the trailer, heaped, at the far end
  const wheel = (x, y) => { const c = (yy) => Array.from({ length: 20 }, (_, j) => { const a = (j / 20) * Math.PI * 2; return P(x + 6 * Math.cos(a), yy, 6 + 6 * Math.sin(a)); }); mk("path", { class: "sil", d: poly(hull([...c(y - 3), ...c(y)])) }, g); ball(x, y, 6, 1.6, g, "nf lo"); };
  const rim = (x0, y0, x1, y1, z) => mk("path", { class: "lo", d: poly(ringAt(P, rings(x0, y0, x1, y1, 1.2, 0.6)[0], z)) }, g);
  box(114, 10, 140, 34, 8, 22); rim(115.5, 11.5, 138.5, 32.5, 22);
  for (const y of [15, 20, 25, 29.5]) for (const x of [119, 124, 129, 134.5]) ball(x, y, 22.5, 2.9);
  for (const y of [19, 25]) for (const x of [122, 127, 132]) ball(x, y, 26, 2.9);
  L([[[114, 34, 15], [140, 34, 15]]]); wheel(127, 37);

  // the crates
  const crates = Array.from({ length: N }, (_, k) => {
    const x = XC + k * STEP, e = box(x - 8.4, YC - 8.4, x + 8.4, YC + 8.4, 0, ZR);
    mk("path", { class: "nf lo", d: [4, 7.5].map((z) => seg(P(x - 7, YC + 8.4, z), P(x + 7, YC + 8.4, z)) + seg(P(x + 8.4, YC - 7, z), P(x + 8.4, YC + 7, z))).join("") }, e.g);
    const gr = mk("g", {}, e.g), [o] = rings(x - 7.2, YC - 7.2, x + 7.2, YC + 7.2, 0.8, 0.4);
    mk("path", { class: "nf lo", d: poly(ringAt(P, o, ZR)) + seg(P(x - 7, YC - 7, ZR), P(x - 7, YC - 7, 4)) }, gr);
    const berries = HEAP.map(([u, v, w]) => ball(x + u, YC + v, ZR + 1 + w, 2.8, gr));
    return { k, e, berries, f: tween(k <= REST ? 1 : 0), last: -1 };
  });

  // the treading vat: staves, two hoops, the must near its rim
  const vat = (r) => circ(r, 48).map((q) => ({ ...q, u: q.u + 127, v: q.v + 61 }));
  put(solid(g), prism(P, front, vat(18), vat(16.5), 0, 22));
  const near = vat(18).filter(front);
  L(near.filter((_, i) => i % 3 === 1).map((q) => [[q.u, q.v, 0.5], [q.u, q.v, 21]]));
  mk("path", { class: "lo", d: poly(ringAt(P, vat(16), 22)) }, g);
  for (const [u, v] of [[-9, -6], [-3, -10], [4, -9], [10, -3], [-11, 2], [-5, -2], [1, -4], [6, 2], [-7, 7], [-1, 4], [3, 9], [9, 6]]) ball(127 + u, 61 + v, 21.5, 3);

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const c of crates) {
      const n = Math.round(tval(c.f, now) * HEAP.length);
      if (n !== c.last) { c.last = n; c.berries.forEach((b, i) => b.setAttribute("display", i < n ? "inline" : "none")); bunches[c.k].setAttribute("display", n > HEAP.length / 2 ? "none" : "inline"); }
      if (!tdone(c.f, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  const mids = crates.map((c) => P(XC + c.k * STEP, YC, ZR / 2)[0]);
  const lo = P(0, 84, 0)[0], hi = P(146, 0, 0)[0], top = P(0, 0, 50)[1], bot = P(146, 84, -5)[1];
  function hit([sx, sy]) {
    if (sx < lo || sx > hi || sy < top || sy > bot) return -1;
    let best = 0;
    mids.forEach((m, k) => { if (Math.abs(m - sx) < Math.abs(mids[best] - sx)) best = k; });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    crates.forEach((c, k) => {
      tset(c.f, k <= (a < 0 ? REST : a) ? 1 : 0, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      c.e.sil.classList.toggle("hi", k === (a < 0 ? REST : a));
    });
    read.textContent = a < 0 ? "rest" : (a + 1) * 15 + " kg";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "grapeharvest",
  means: "Harvest in the vines: crates heap with grapes up to the pointer, and the bunches above them leave the vine.",
  rules: [1, 2, 5, 6],
  range: [0, 50, 100],
  tour: [[91, 150], [146, 177], [201, 203], null],
  mount,
});

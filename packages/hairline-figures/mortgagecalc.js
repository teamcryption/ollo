/**
 * Mortgage calculator: a desk calculator built as a house, standing on its
 * base: a gabled roof with a chimney, a wide screen under the gable, and keys
 * below it on the front wall, one of them tall like a front door. The pointer
 * picks a key: it sinks into the wall, the keys round it sink less, and the
 * repayment bars on the screen change while the roof pops up. At rest the door key stands out,
 * bright. The slider is the stagger.
 *
 * The pattern: a grid on a face plane; the hit is on the keys' rest plane.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 72, D = 26, ZW = 60, ZR = 90, OV = 6, TH = 5, OUT = 7, UP = 11, K = 12, BARS = 7;
const CX = [12, 28, 44, 60], CZ = [12, 26.5, 41];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-12, -10, -4], [W + 12, D + 20, -4], [W + 12, -10, -4], [-12, D + 20, -4], [W / 2, -OV, ZR + TH + UP + 4], [W / 2, D + OV, ZR + TH]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => put(solid(g), prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1));
  const onFace = (pts, r, y) => fillet(pts, pts.map(() => r), 4).map(([x, z]) => P(x, y, z));
  const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

  box(-12, -10, W + 12, D + 20, -4, 0, 6, 2);
  // the wall: a gabled block, its face toward us
  const gable = [[0, 0], [W, 0], [W, ZW], [W / 2, ZR], [0, ZW]];
  mk("path", { class: "sil", d: poly(hull([...onFace(gable, 1, 0), ...onFace(gable, 1, D)])) }, g);
  mk("path", { class: "nf lo", d: open([P(0, D, ZW), P(W / 2, D, ZR), P(W, D, ZW)]) }, g);
  // the side window
  const side = (y0, z0, y1, z1) => poly(fillet([[y0, z0], [y1, z0], [y1, z1], [y0, z1]], [1, 1, 1, 1], 3).map(([y, z]) => P(W, y, z)));
  mk("path", { class: "nf lo", d: side(7, 24, 19, 42) + seg(P(W, 13, 24), P(W, 13, 42)) + seg(P(W, 7, 33), P(W, 19, 33)) }, g);

  const roof = mk("g", {}, g), lift = tween(0);
  let lastL = NaN;
  // the roof: two slabs, then a chimney on the near slope
  const slope = (ZR - ZW) / (W / 2), eave = ZW - OV * slope;
  function slab(xe) {
    const q = [[xe, eave], [W / 2, ZR], [W / 2, ZR + TH], [xe, eave + TH]];
    mk("path", { class: "sil", d: poly(hull([...onFace(q, 0.8, -OV), ...onFace(q, 0.8, D + OV)])) }, roof);
    mk("path", { class: "nf lo", d: poly(onFace(q, 0.8, D + OV)) }, roof);
  }
  slab(-OV);
  slab(W + OV);
  const hAt = (x) => ZR + TH - (x - W / 2) * slope;
  const ch = (x, y, z) => P(x, y, z), c0 = 48, c1 = 58, y0 = 0, y1 = 10, zt = ZR + 8;
  mk("path", { class: "sil", d: poly(hull([ch(c0, y1, hAt(c0)), ch(c1, y1, hAt(c1)), ch(c1, y0, hAt(c1)), ch(c0, y0, zt), ch(c0, y1, zt), ch(c1, y0, zt), ch(c1, y1, zt)])) }, roof);
  put(solid(roof), prism(P, front, ...rings(c0 - 1.5, y0 - 1.5, c1 + 1.5, y1 + 1.5, 1, 1.4), zt, zt + 3));

  // the screen, its bars, and the keys
  const sx0 = 13, sx1 = W - 13, sz0 = 51.5, sz1 = 66;
  mk("path", { d: poly(onFace(rect(sx0, sz0, sx1, sz1), 2, D)) }, g);
  const bars = [];
  for (let i = 0; i < BARS; i++) bars.push({ x: sx0 + 5 + i * 6, el: mk("path", { class: "nf lo" }, g), h: tween(4), last: NaN });
  g.append(roof);

  const keys = [];
  for (let r = 2; r >= 0; r--) for (let c = 0; c < 4; c++) {
    if (c === 2 && r === 0) continue;
    const tall = c === 2 && r === 1, z0 = (tall ? CZ[0] : CZ[r]) - K / 2, z1 = CZ[r] + K / 2, grp = mk("g", {}, g);
    const k = { c, r, tall, x: CX[c], z: (z0 + z1) / 2, z0, z1, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), out: tween(OUT), last: NaN };
    keys.push(k);
  }
  const FAV = keys.findIndex((k) => k.tall);
  keys.forEach((k, i) => { k.no = i; });
  function drawKey(k, out) {
    if (out === k.last) return;
    k.last = out;
    const q = rect(k.x - K / 2, k.z0, k.x + K / 2, k.z1), face = onFace(q, 2.2, D + out);
    k.sil.setAttribute("d", poly(hull([...onFace(q, 2.2, D), ...face])));
    const s = 1.3, zk = (k.z0 + k.z1) / 2;
    k.cr.setAttribute("d", poly(onFace(rect(k.x - K / 2 + s, k.z0 + s, k.x + K / 2 - s, k.z1 - s), 1.4, D + out))
      + (k.tall ? seg(P(k.x + 3, D + out, zk - 1.5), P(k.x + 3, D + out, zk + 1.5)) : ""));
  }
  function drawBar(b, h) {
    if (h === b.last) return;
    b.last = h;
    b.el.setAttribute("d", poly(onFace(rect(b.x - 2, sz0 + 1.8, b.x + 2, sz0 + 1.8 + h), 0.5, D)));
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const k of keys) { drawKey(k, tval(k.out, now)); if (!tdone(k.out, now)) m = true; }
    for (const b of bars) { drawBar(b, tval(b.h, now)); if (!tdone(b.h, now)) m = true; }
    const l = tval(lift, now);
    if (l !== lastL) { lastL = l; roof.setAttribute("transform", `translate(0 ${(P(0, 0, l)[1] - P(0, 0, 0)[1]).toFixed(2)})`); }
    return m || !tdone(lift, now);
  });
  bag.add(B.unregister);

  const mids = keys.map((k) => [P(k.x, D + OUT, k.z0 + K / 2), P(k.x, D + OUT, k.z1 - K / 2)]);
  function hit([sx, sy]) {
    let best = -1, bd = 34;
    mids.forEach((m, i) => { for (const q of m) { const d = Math.hypot(q[0] - sx, q[1] - sy); if (d < bd) { bd = d; best = i; } } });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), o = keys[a < 0 ? FAV : a];
    act = a;
    for (const k of keys) {
      const d = Math.hypot(k.x - o.x, k.z - o.z) / 15;
      const out = a < 0 ? (k.tall ? OUT + 3 : OUT - 2 * ((k.no * 2) % 3)) : clamp(0.8 + d * 3.2, 0.8, OUT + 3);
      tset(k.out, out, now, d * stag);
      k.sil.classList.toggle("hi", k === o);
    }
    bars.forEach((b, i) => {
      const t = a < 0 ? 10.5 - i * 1.3 : 2 + 8.6 * Math.abs(Math.sin(0.9 + a * 0.8 + i * (0.25 + a * 0.05)));
      tset(b.h, t, now, i * stag);
    });
    tset(lift, a < 0 ? 0 : UP, now, 0);
    read.textContent = a < 0 ? "rest" : (2 + a * 0.5).toFixed(1) + "%";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "mortgagecalc",
  means: "A calculator built as a house: the key under the pointer sinks in, the roof pops up and the bars on the screen change.",
  rules: [1, 2, 5, 9],
  range: [0, 45, 90],
  tour: [[135, 205], [161, 190], [213, 186], null],
  mount,
});

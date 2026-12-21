/**
 * Charity shop rail: a clothes rail on two stands, a row of donated garments
 * on hangers along it, of different cuts and lengths, and two donation bags
 * slumped in front, one open. The pointer picks a garment along the rail: it
 * is lifted off the bar to be looked at, the ones beside it rise a little,
 * staggered from it. At rest one dress is half lifted, bright. The slider is
 * the stagger.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CUT = [[5, 7, 26], [6, 6, 19], [4.5, 9, 33], [6, 7.5, 23], [5, 8, 29], [6.5, 6.5, 17]];
const N = CUT.length, STEP = 10, X0 = 8, RW = X0 * 2 + (N - 1) * STEP, YC = 14, ZT = 50, SW = 2.6, LIFT = 19, FAV = 2;
const REST = [0, 1, 9, 0, 2, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-10, -4, 0], [RW + 10, 42, 0], [RW + 10, -4, 0], [-10, 42, 0], [X0, YC, 57 + LIFT], [RW - X0, YC, 57 + LIFT]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const s = solid(par); const [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const taper = (par, foot, top, inner, z0, z1) => { const s = solid(par); put(s, { sil: poly(hull(ringAt(P, foot, z0).concat(ringAt(P, top, z1)))), crease: open(ringAt(P, run(inner, front), z1)) }); return s; };
  box(g, -10, -4, RW + 10, 42, 0, 2, 6, 2);
  box(g, -4, YC - 8, 4, YC + 8, 2, 4, 2, 0.8);
  box(g, -1.2, YC - 1.2, 1.2, YC + 1.2, 4, 56, 1, 0.4);
  box(g, -2, YC - 1.2, RW + 2, YC + 1.2, 54, 56.5, 1.1, 0.4);

  const items = [];
  for (let k = 0; k < N; k++) {
    const grp = mk("g", {}, g);
    const hang = mk("path", { class: "nf lo" }, grp), sil = mk("path", { class: "sil" }, grp), cr = mk("path", { class: "nf lo" }, grp);
    items.push({ k, x: X0 + k * STEP, cut: CUT[k], sil, cr, hang, z: tween(REST[k]), last: NaN });
  }
  box(g, RW - 4, YC - 8, RW + 4, YC + 8, 2, 4, 2, 0.8);
  box(g, RW - 1.2, YC - 1.2, RW + 1.2, YC + 1.2, 4, 56, 1, 0.4);
  // the donation bags: one tied shut, one open with a sleeve spilling over its rim
  taper(g, rrect(2, 26, 20, 40, 6, 6), rrect(5, 28.5, 17, 37.5, 4, 6), rrect(6, 29.5, 16, 36.5, 3, 6), 2, 13);
  taper(g, rrect(6, 29.5, 16, 36.5, 3, 6), rrect(9, 31.5, 13, 34.5, 1.5, 4), rrect(9.6, 32.1, 12.4, 33.9, 1, 4), 13, 16);
  taper(g, rrect(10, 32.2, 12, 33.8, 0.8, 3), rrect(8.5, 31, 13.5, 35, 1.8, 4), rrect(9.2, 31.7, 12.8, 34.3, 1.2, 3), 16, 18.5);
  taper(g, rrect(24, 28, 44, 42, 6, 6), rrect(26, 29, 42, 41, 5, 6), rrect(27.4, 30.4, 40.6, 39.6, 3.8, 6), 2, 13);
  mk("path", { class: "nf lo", d: open([P(30, 30, 13), P(31, 27, 11), P(33, 26, 6)]) + open([P(35, 30, 13), P(36, 27.5, 10.5), P(37.5, 27, 6)]) }, g);

  function profile(x, cut, zt) {
    const [ws, wh, len] = cut;
    const pts = [[YC - ws, zt], [YC - ws - 1.6, zt - 3], [YC - wh, zt - len], [YC + wh, zt - len], [YC + ws + 1.6, zt - 3], [YC + ws, zt]];
    return fillet(pts, [2, 2, 1.5, 1.5, 2, 2], 4).map(([y, z]) => P(x, y, z));
  }
  function draw(it, lift) {
    if (lift === it.last) return;
    it.last = lift;
    const zt = ZT + lift, x = it.x, ws = it.cut[0], xn = x + SW / 2;
    it.sil.setAttribute("d", poly(hull(profile(x - SW / 2, it.cut, zt).concat(profile(xn, it.cut, zt)))));
    it.cr.setAttribute("d", open([P(xn, YC - 2.2, zt), P(xn, YC, zt - 3.5), P(xn, YC + 2.2, zt)]) + seg(P(xn, YC - it.cut[1] + 1, zt - it.cut[2] + 2.5), P(xn, YC + it.cut[1] - 1, zt - it.cut[2] + 2.5)));
    it.hang.setAttribute("d", open([P(x, YC + 1.5, zt + 6.5), P(x, YC, zt + 7), P(x, YC, zt + 4)]) + open([P(x, YC - ws, zt + 0.4), P(x, YC, zt + 4), P(x, YC + ws, zt + 0.4)]));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) { draw(it, tval(it.z, now)); if (!tdone(it.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: each garment's rest middle, nearest along the screen's x
  const mids = items.map((it) => P(it.x, YC, ZT - it.cut[2] / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 20 && Math.abs(mids[best][1] - sy) < 50 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((it, k) => {
      const dd = Math.abs(k - a), z = a < 0 ? REST[k] : dd === 0 ? LIFT : dd === 1 ? 6 : 0;
      tset(it.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      it.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "item " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "charityshop",
  means: "A charity shop rail of donated clothes: the garment under the pointer lifts off the bar, the ones beside it rise a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[182, 136], [218, 154], [254, 172], null],
  mount,
});

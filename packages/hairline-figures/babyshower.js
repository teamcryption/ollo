/**
 * Baby shower: a party table on four legs with four wrapped gifts of
 * different sizes, ribbons and bows, and a baby bottle at the end. The
 * pointer picks a gift by where it stands: its lid lifts off, the lids beside
 * it lift a little, staggered from it. At rest the tall gift's lid is bright.
 * The slider is the stagger.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const GIFTS = [[4, 18, 13], [27, 22, 23], [54, 14, 11], [73, 19, 17]];
const TZ = 32, Y0 = -4, Y1 = 34, CY = 15, LIFT = 18, FAV = 1, LH = 4;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-4, Y0, 0], [110, Y1, 0], [110, Y0, 0], [-4, Y1, 0], [38, CY, TZ + 23 + LIFT + 6], [80, CY, TZ + 17 + LIFT + 6]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };

  for (const [x, y] of [[2, 0], [2, 30], [104, 0], [104, 30]]) box(g, x - 2, y - 2, x + 2, y + 2, 0, TZ - 3, 1, 0.6);
  box(g, -4, Y0, 110, Y1, TZ - 3, TZ, 5, 2);

  const items = GIFTS.map(([x0, s, h], k) => {
    const y0 = CY - s / 2, x1 = x0 + s, y1 = y0 + s, cx = x0 + s / 2, grp = mk("g", {}, g), zb = TZ + h - LH + 1;
    box(grp, x0, y0, x1, y1, TZ, zb, 1.5, 0.8);
    mk("path", { class: "nf lo", d: seg(P(cx, y1, TZ), P(cx, y1, zb)) + seg(P(x1, CY, TZ), P(x1, CY, zb)) }, grp);
    const lid = solid(grp), rib = mk("path", { class: "nf lo" }, grp), bow = mk("path", {}, grp);
    return { k, x0, y0, x1, y1, cx, zb, lid, rib, bow, z: tween(0), last: NaN };
  });

  // the baby bottle: body, collar and teat
  const bg = mk("g", {}, g), BX = 100;
  put(solid(bg), prism(P, front, disc(BX, CY, 4.5), disc(BX, CY, 3.5), TZ, TZ + 16));
  mk("path", { class: "nf lo", d: [5, 9, 13].map((z) => seg(P(BX + 3.2, CY + 3.2, TZ + z), P(BX + 4.4, CY + 1, TZ + z))).join("") }, bg);
  put(solid(bg), prism(P, front, disc(BX, CY, 5), disc(BX, CY, 4), TZ + 16, TZ + 19));
  const teat = [];
  for (const [r, z] of [[3.2, 19], [2.6, 21.5], [1.6, 23.5], [0.6, 24.5]]) teat.push(...ringAt(P, disc(BX, CY, r, 16), TZ + z));
  mk("path", { class: "sil", d: poly(hull(teat)) }, bg);

  function draw(it, lift) {
    if (lift === it.last) return;
    it.last = lift;
    const { x0, y0, x1, y1, cx } = it, z0 = it.zb - 1 + lift, zt = z0 + LH;
    const [o, i] = rings(x0 - 1, y0 - 1, x1 + 1, y1 + 1, 2, 1);
    put(it.lid, prism(P, front, o, i, z0, zt));
    it.rib.setAttribute("d", seg(P(cx, y0 - 1, zt), P(cx, y1 + 1, zt)) + seg(P(x0 - 1, CY, zt), P(x1 + 1, CY, zt)) +
      seg(P(cx, y1 + 1, z0), P(cx, y1 + 1, zt)) + seg(P(x1 + 1, CY, z0), P(x1 + 1, CY, zt)));
    const loop = (sg) => { const pts = []; for (let j = 0; j < 18; j++) { const a = (j / 18) * Math.PI * 2; pts.push(P(cx + sg * (3 + 3 * Math.cos(a)), CY, zt + 2.6 + 2.4 * Math.sin(a))); } return poly(pts); };
    it.bow.setAttribute("d", loop(-1) + loop(1));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) { draw(it, tval(it.z, now)); if (!tdone(it.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = items.map((it) => P(it.cx, CY, (TZ + it.zb) / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 26 && Math.abs(mids[best][1] - sy) < 50 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((it, k) => {
      const dd = Math.abs(k - a), z = a < 0 ? 0 : dd === 0 ? LIFT : dd === 1 ? 5 : 0;
      tset(it.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      it.lid.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "gift " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "babyshower",
  means: "A baby shower table of wrapped gifts and a bottle: the lid of the gift under the pointer lifts off, its neighbours lift a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[136, 99], [176, 82], [247, 147], null],
  mount,
});

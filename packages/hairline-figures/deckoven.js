/**
 * Deck oven: a bakery oven of three stacked decks on short legs, a flue on
 * its roof, each deck behind a drop-down door with a bar handle. The pointer
 * picks the deck nearest it by height: that door falls open flat and a peel
 * slides out over it carrying a loaf; the doors beside it crack open a
 * little, staggered from it. At rest the middle door stands ajar, bright.
 * The slider is the stagger.
 *
 * The pattern: one of many in a single column; the hit is the nearest rest
 * centre by screen y.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 64, Y1 = 46, ZB = 8, ZT = 104, DZ = [18, 46, 74], DH = 20, T = 2;
const REST = [3, 16, 0], FAV = 1, OPEN = 88, SLIDE = 42;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[0, 0, 0], [X1, Y1, 0], [X1, 0, ZT], [0, Y1, ZT], [0, 0, ZT + 10], [32, Y1 + 36, DZ[0]], [X1, Y1 + 22, DZ[0]]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // legs, back to front, then the body with the deck mouths on its face and the flue
  for (const [x, y] of [[3, 3], [55, 3], [3, 37], [55, 37]]) {
    const [r, i] = rings(x, y, x + 6, y + 6, 2, 0.8);
    put(solid(g), prism(P, front, r, i, 0, ZB));
  }
  const body = solid(g), [br, bi] = rings(0, 0, X1, Y1, 6, 1.6);
  put(body, prism(P, front, br, bi, ZB, ZT));
  const mouths = DZ.map((z) => poly(fillet([[11, z + 3], [53, z + 3], [53, z + 17], [11, z + 17]], [2, 2, 2, 2], 4).map(([x, zz]) => P(x, Y1, zz))));
  mk("path", { class: "nf lo", d: mouths.join("") }, body.g);
  const [fr, fi] = rings(46, 8, 55, 17, 4.5, 1);
  put(solid(g), prism(P, front, fr, fi, ZT, ZT + 10));

  const door2d = fillet([[8, 0], [56, 0], [56, DH], [8, DH]], [1.5, 1.5, 1.5, 1.5], 4);
  const decks = DZ.map((z0, k) => {
    const grp = mk("g", {}, g);
    const door = solid(grp), handle = mk("path", { class: "nf" }, grp);
    const blade = solid(grp), loaf = solid(grp), stick = mk("path", { class: "nf" }, grp);
    return { k, z0, door, handle, blade, loaf, stick, a: tween(REST[k]), s: tween(0), last: "" };
  });

  function draw(d, a, s) {
    const key = a.toFixed(2) + "," + s.toFixed(2);
    if (key === d.last) return;
    d.last = key;
    const sa = Math.sin(rad(a)), ca = Math.cos(rad(a)), z0 = d.z0;
    const pt = (u, v, o) => P(u, Y1 + v * sa + o * ca, z0 + v * ca - o * sa);
    const inside = door2d.map(([u, v]) => pt(u, v, 0)), outside = door2d.map(([u, v]) => pt(u, v, T));
    d.door.sil.setAttribute("d", poly(hull(inside.concat(outside))));
    d.door.cr.setAttribute("d", poly(outside));
    d.handle.setAttribute("d", seg(pt(16, 16, T), pt(16, 16, T + 2.5)) + seg(pt(48, 16, T), pt(48, 16, T + 2.5)) + seg(pt(15, 16, T + 2.5), pt(49, 16, T + 2.5)));
    // the peel only leaves once the door is down: its tip, then the handle, then the blade and loaf
    const sl = s * clamp((a - 45) / 40, 0, 1), y0 = Y1 + 0.5, tip = Y1 + sl - 6;
    const b0 = Math.max(tip - 36, y0), b1 = tip - 16;
    if (b1 - b0 > 1.5) {
      put(d.blade, prism(P, front, ...rings(26, b0, 38, b1, 3, 0.8), z0 + 1, z0 + 2));
      const cy = tip - 26, l0 = Math.max(cy - 7, y0), l1 = cy + 7;
      if (l1 - l0 > 1.5) put(d.loaf, prism(P, front, ...rings(27, l0, 37, l1, 4.5, 1.2), z0 + 2, z0 + 8));
      else put(d.loaf, { sil: "", crease: "" });
    } else { put(d.blade, { sil: "", crease: "" }); put(d.loaf, { sil: "", crease: "" }); }
    d.stick.setAttribute("d", tip > y0 ? open([P(32, Math.max(b1, y0), z0 + 1.6), P(32, tip, z0 + 1.6)]) : "");
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const d of decks) { draw(d, tval(d.a, now), tval(d.s, now)); if (!tdone(d.a, now) || !tdone(d.s, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the nearest deck's rest centre by screen y, inside the oven's width
  const mids = DZ.map((z) => P(32, Y1, z + DH / 2)), xl = P(0, Y1, 0)[0] - 10, xr = P(X1, 0, 0)[0] + 10;
  function hit([sx, sy]) {
    if (sx < xl || sx > xr) return -1;
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[1] - sy); if (dd < bd) { bd = dd; best = k; } });
    return bd < 40 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    decks.forEach((d, k) => {
      const dd = Math.abs(k - a), delay = from < 0 ? 0 : Math.abs(k - from) * stag;
      tset(d.a, a < 0 ? REST[k] : dd === 0 ? OPEN : dd === 1 ? 10 : 0, now, delay);
      tset(d.s, a === k ? SLIDE : 0, now, delay);
      d.door.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "deck " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "deckoven",
  means: "A three-deck bakery oven: the door nearest the pointer drops open and a peel slides out a loaf; the doors beside it crack open.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[172, 232], [172, 183], [172, 137], null],
  mount,
});

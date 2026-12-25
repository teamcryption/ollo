/**
 * Ambulance bay: a back wall with a canopy reaching out over two bays and two
 * ambulances parked nose in, each a box body with a cab, wheels, beacons and
 * a heart on its side, its two rear doors facing out. The pointer picks an
 * ambulance: its rear doors swing wide, staggered leaf by leaf, the other's
 * close to a crack. At rest one ambulance stands ajar, bright. The slider is
 * the stagger.
 */
const {
  Cam, fit, facing, hull, poly, prism, proj, rad, rings, rrect, ringAt, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XR = 82, ZB = 7, ZT = 42, W = 28, YS = [6, 46], FAV = 1, OPEN = 100, REST = [0, 42];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-10, -6, 0], [100, -6, 0], [-10, 84, 0], [100, 84, 0], [-10, -6, 62], [100, 84, 0]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, a, i, z0, z1)); return s; };

  const fl = box(g, -10, -6, 100, 86, -3, 0, 4, 1.6);
  mk("path", { class: "nf lo", d: seg(P(4, 40, 0), P(96, 40, 0)) + seg(P(4, 80, 0), P(96, 80, 0)) }, fl.g);
  box(g, -10, -6, -4, 86, 0, 62, 2, 1); // the back wall

  const vans = YS.map((y0, k) => {
    const y1 = y0 + W, vg = mk("g", {}, g);
    const cab = solid(vg), foot = rrect(8, y0 + 1, 32, y1 - 1, 4, 6), top = rrect(20, y0 + 2, 32, y1 - 2, 3, 6);
    cab.sil.setAttribute("d", poly(hull(ringAt(P, foot, ZB).concat(ringAt(P, foot, 22), ringAt(P, top, 34)))));
    const body = box(vg, 30, y0, XR, y1, ZB, ZT, 3, 1.4);
    // the heart on the near side, a stripe and the doorway in the rear
    const side = (x, z) => P(x, y1, z), heart = [];
    for (let i = 0; i <= 32; i++) { const t = (i / 32) * Math.PI * 2; heart.push(side(56 + 0.38 * 16 * Math.sin(t) ** 3, 28 + 0.38 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)))); }
    mk("path", { class: "nf lo", d: poly(heart) + seg(side(32, 16), side(XR - 2, 16)) }, body.g);
    mk("path", { class: "lo", d: poly([P(XR, y0 + 3, ZB + 2), P(XR, y1 - 3, ZB + 2), P(XR, y1 - 3, ZT - 3), P(XR, y0 + 3, ZT - 3)]) }, vg);
    // a stretcher seen through the doorway
    mk("path", { class: "nf lo", d: poly([P(XR, y0 + 8, 14), P(XR, y1 - 8, 14), P(XR, y1 - 8, 18), P(XR, y0 + 8, 18)]) }, vg);
    for (const wx of [18, 70]) {
      const ring = (y) => Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return P(wx + 7 * Math.cos(t), y, 7 + 7 * Math.sin(t)); });
      const w = solid(vg); w.sil.setAttribute("d", poly(hull(ring(y1 - 4).concat(ring(y1 + 0.5)))));
    }
    for (const by of [y0 + 3, y1 - 6]) box(vg, XR - 6, by, XR - 2, by + 3, ZT, ZT + 3, 1, 0.4);
    const leaves = [solid(vg), solid(vg)];
    return { k, y0, y1, leaves, win: mk("path", { class: "nf lo" }, vg), a: [tween(REST[k]), tween(REST[k])], last: [NaN, NaN] };
  });
  box(g, -10, -6, 40, 86, 52, 56, 2, 1); // the canopy, over the cabs

  function draw(v, j, a) {
    if (a === v.last[j]) return;
    v.last[j] = a;
    const hw = W / 2 - 1.5, hy = j === 0 ? v.y0 + 1.5 : v.y1 - 1.5, dir = j === 0 ? 1 : -1;
    const c = Math.cos(rad(a)), s = Math.sin(rad(a)), L = (u, z, d = 0) => P(XR + u * s + d * c, hy + dir * u * c - dir * d * s, z);
    const pts = [];
    for (const u of [0, hw]) for (const z of [ZB + 1, ZT - 1]) for (const d of [0, 1.5]) pts.push(L(u, z, d));
    v.leaves[j].sil.setAttribute("d", poly(hull(pts)));
    v.leaves[j].cr.setAttribute("d", poly([L(3, ZT - 13, 1.5), L(hw - 3, ZT - 13, 1.5), L(hw - 3, ZT - 5, 1.5), L(3, ZT - 5, 1.5)]));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const v of vans) for (let j = 0; j < 2; j++) { draw(v, j, tval(v.a[j], now)); if (!tdone(v.a[j], now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 20);
    if (x < 20 || x > 100 || y < 0 || y > 82) return -1;
    return y < 40 ? 0 : 1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    vans.forEach((v, k) => {
      const t = a < 0 ? REST[k] : k === a ? OPEN : 6;
      v.a.forEach((tw, j) => tset(tw, t, now, (from < 0 ? 0 : Math.abs(k - from) * stag * 2) + j * stag));
      v.leaves.forEach((l) => l.sil.classList.toggle("hi", k === (a < 0 ? FAV : a)));
    });
    read.textContent = a < 0 ? "rest" : a + 1 + "·" + OPEN + "°";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "ambulancebay",
  means: "Two ambulances under a bay canopy: the one under the pointer swings its rear doors wide, leaf by leaf, the other closes to a crack.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[277, 180], [222, 208], [205, 225], null],
  mount,
});
